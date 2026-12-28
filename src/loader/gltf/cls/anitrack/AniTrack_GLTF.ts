import RedGPUContext from "../../../../context/RedGPUContext";
import Mesh from "../../../../display/mesh/Mesh";
import AnimationData_GLTF from "../AnimationData_GLTF";
import {PointerTargetBinding} from "../../parsers/animation/resolveAnimationPointer_GLTF";
import shaderCode from './compute.wgsl'

const MORPH_COMPUTE_CACHE = new WeakMap<GPUDevice, {
    shaderModule: GPUShaderModule;
    pipeline: GPUComputePipeline;
}>();

/**
 * [KO] 모프 타겟 애니메이션 연산에 사용되는 메쉬별 GPU 리소스 구조체입니다.
 * [EN] Per-mesh GPU resource structure used for morph target animation computation.
 */
type MeshResources = {
    /**
     * [KO] 컴퓨트 바인드 그룹
     * [EN] Compute bind group
     */
    bindGroup: GPUBindGroup;
    /**
     * [KO] 원본 정점 데이터 GPU 버퍼
     * [EN] Original vertex data GPU buffer
     */
    originBuffer: GPUBuffer;
    /**
     * [KO] 모프 인터리브 데이터 GPU 버퍼
     * [EN] Morph interleaved data GPU buffer
     */
    morphInterleavedBuffer: GPUBuffer;
};

/**
 * [KO] glTF 애니메이션의 개별 채널(회전, 이동, 스케일, 모프 가중치, JSON Pointer) 트랙과 보간 상태를 관리하는 내부 클래스입니다.
 * [EN] Internal class managing individual glTF animation channel tracks (rotation, translation, scale, morph weights, JSON Pointer) and interpolation states.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category GLTF
 */
class AniTrack_GLTF {
    /**
     * [KO] 마지막으로 탐색된 이전 키프레임 인덱스
     * [EN] Last searched previous keyframe index
     */
    lastPrevIdx: number = -1
    /**
     * [KO] 마지막으로 탐색된 다음 키프레임 인덱스
     * [EN] Last searched next keyframe index
     */
    lastNextIdx: number = -1
    /**
     * [KO] 마지막으로 계산된 보간 비율 값
     * [EN] Last calculated interpolation ratio value
     */
    lastInterpolationValue: number = 0
    /**
     * [KO] 쿼터니언 보간 연산 캐시 테이블
     * [EN] Quaternion interpolation calculation cache table
     */
    cacheTable: Record<number, Float32Array> = {};
    #destroyed: boolean = false;
    #timeAnimationInfo: AnimationData_GLTF | null = null;
    #aniDataAnimationInfo: AnimationData_GLTF | null = null;
    #animationTargetMesh: Mesh | null = null;
    #computeShader: GPUShaderModule | null = null;
    #computePipeline: GPUComputePipeline | null = null;
    #animationDataListBuffer: GPUBuffer | null = null;

    /**
     * [KO] 모프 가중치 애니메이션이 적용될 대상 메쉬 목록
     * [EN] List of target meshes to which morph weight animation is applied
     */
    weightMeshes: Mesh[];
    #uniformBuffer: GPUBuffer | null = null;

    /**
     * [KO] `AniTrack_GLTF` 인스턴스를 생성합니다.
     * [EN] Creates an `AniTrack_GLTF` instance.
     *
     * @param key -
     * [KO] 애니메이션 속성 키 (`'rotation'`, `'translation'`, `'scale'`, `'weights'`, `'pointer'`)
     * [EN] Animation property key (`'rotation'`, `'translation'`, `'scale'`, `'weights'`, `'pointer'`)
     * @param time -
     * [KO] 키프레임 시간 데이터
     * [EN] Keyframe time data
     * @param data -
     * [KO] 키프레임 변환값 데이터
     * [EN] Keyframe transform value data
     * @param interpolation -
     * [KO] 보간 방식 (`'STEP'`, `'LINEAR'`, `'CUBICSPLINE'`)
     * [EN] Interpolation mode (`'STEP'`, `'LINEAR'`, `'CUBICSPLINE'`)
     * @param targetMesh -
     * [KO] 애니메이션 대상 메쉬
     * [EN] Target mesh for animation
     * @param weightMeshes -
     * [KO] 모프 가중치 적용 대상 메쉬 배열
     * [EN] Array of target meshes for morph weight application
     * @param pointerBinding -
     * [KO] `KHR_animation_pointer` 런타임 바인딩 (선택)
     * [EN] Optional `KHR_animation_pointer` runtime binding
     */
    constructor(key: string, time: AnimationData_GLTF, data: AnimationData_GLTF, interpolation: string, targetMesh: Mesh, weightMeshes: Mesh[], pointerBinding: PointerTargetBinding | null = null) {
        this.timeAnimationInfo = time
        this.aniDataAnimationInfo = data
        this.animationTargetMesh = targetMesh
        this.weightMeshes = weightMeshes
        this.pointerBinding = pointerBinding
        this.#uniformData = new Float32Array(8);

        switch (key) {
            case 'rotation':
                this.keyType = 1;
                break;
            case 'translation':
                this.keyType = 2;
                break;
            case 'scale':
                this.keyType = 3;
                break;
            case 'weights':
                this.keyType = 4;
                break;
            case 'pointer':
                this.keyType = 5;
                break;
            default:
                this.keyType = 0;
                break;
        }

        switch (interpolation) {
            case 'STEP':
                this.interpolationType = 0;
                break;
            case 'LINEAR':
                this.interpolationType = 1;
                break;
            case 'CUBICSPLINE':
                this.interpolationType = 2;
                break;
            default:
                this.interpolationType = 1;
                break;
        }
    }

    /**
     * [KO] 키프레임 시간(`input`) 애니메이션 데이터
     * [EN] Keyframe time (`input`) animation data
     */
    get timeAnimationInfo(): AnimationData_GLTF {
        const info = this.#timeAnimationInfo;
        if (this.#destroyed || !info) throw new Error('AniTrack_GLTF has been destroyed.');
        return info;
    }

    /**
     * [KO] 정수형으로 인코딩된 애니메이션 키 타입 (1: 회전, 2: 이동, 3: 스케일, 4: 모프 가중치, 5: JSON Pointer)
     * [EN] Integer-encoded animation key type (1: rotation, 2: translation, 3: scale, 4: morph weights, 5: JSON Pointer)
     */
    keyType: number;
    /**
     * [KO] `KHR_animation_pointer` 트랙의 런타임 프로퍼티 적용 바인딩
     * [EN] Runtime property binding for a `KHR_animation_pointer` track
     */
    pointerBinding: PointerTargetBinding | null = null;
    /**
     * [KO] 정수형으로 인코딩된 보간 방식 (0: STEP, 1: LINEAR, 2: CUBICSPLINE)
     * [EN] Integer-encoded interpolation mode (0: STEP, 1: LINEAR, 2: CUBICSPLINE)
     */
    interpolationType: number;
    /**
     * [KO] 마지막으로 조회된 캐시 키
     * [EN] Last looked-up cache key
     */
    lastCachedKey: number = -1;
    /**
     * [KO] 마지막으로 조회된 캐시 데이터
     * [EN] Last looked-up cache data
     */
    lastCachedItem: Float32Array | null = null;

    set timeAnimationInfo(value: AnimationData_GLTF | null) {
        this.#timeAnimationInfo = value;
    }

    /**
     * [KO] 키프레임 변환값(`output`) 애니메이션 데이터
     * [EN] Keyframe transform value (`output`) animation data
     */
    get aniDataAnimationInfo(): AnimationData_GLTF {
        const info = this.#aniDataAnimationInfo;
        if (this.#destroyed || !info) throw new Error('AniTrack_GLTF has been destroyed.');
        return info;
    }

    set aniDataAnimationInfo(value: AnimationData_GLTF | null) {
        this.#aniDataAnimationInfo = value;
    }

    /**
     * [KO] 애니메이션이 적용될 대상 메쉬
     * [EN] Target mesh to which the animation is applied
     */
    get animationTargetMesh(): Mesh {
        const mesh = this.#animationTargetMesh;
        if (this.#destroyed || !mesh) throw new Error('AniTrack_GLTF has been destroyed.');
        return mesh;
    }
    #uniformData: Float32Array;
    #meshResourcesMap: Map<Mesh, MeshResources> = new Map();

    set animationTargetMesh(value: Mesh | null) {
        this.#animationTargetMesh = value;
    }

    /**
     * [KO] 컴퓨트 셰이더를 디스패치하여 대상 메쉬의 모프 타겟 가중치 변형을 계산합니다.
     * [EN] Dispatches the compute shader to calculate morph target weight deformation for the target mesh.
     *
     * @param redGPUContext -
     * [KO] RedGPU 컨텍스트
     * [EN] RedGPU context
     * @param computePassEncoder -
     * [KO] 컴퓨트 패스 인코더
     * [EN] Compute pass encoder
     * @param targetMesh -
     * [KO] 모프 변형을 적용할 대상 메쉬
     * [EN] Target mesh to apply morph deformation
     * @param interpolationValue -
     * [KO] 현재 키프레임 간 보간 비율
     * [EN] Interpolation ratio between current keyframes
     * @param prevIDX -
     * [KO] 이전 키프레임 인덱스
     * [EN] Previous keyframe index
     * @param nextIDX -
     * [KO] 다음 키프레임 인덱스
     * [EN] Next keyframe index
     */
    renderWeight(redGPUContext: RedGPUContext,
                 computePassEncoder: GPUComputePassEncoder,
                 targetMesh: Mesh, interpolationValue: number, prevIDX: number, nextIDX: number) {
        const {gpuDevice} = redGPUContext;
        if (!this.#computeShader) {
            this.#initCommonCompute(redGPUContext);
        }
        if (!this.#meshResourcesMap.has(targetMesh)) {
            this.#initMeshResources(redGPUContext, targetMesh);
        }
        const resources = this.#meshResourcesMap.get(targetMesh);
        const geometry = targetMesh.geometry;
        const morphInfo = targetMesh.animationInfo.morphInfo;
        if (!resources || !geometry || !morphInfo || !this.#uniformBuffer || !this.#computePipeline) return;
        const uniformData = this.#uniformData;
        uniformData[0] = interpolationValue;
        uniformData[1] = prevIDX;
        uniformData[2] = nextIDX;
        uniformData[3] = morphInfo.morphInfoDataList.length;
        uniformData[4] = geometry.vertexBuffer.stride;
        uniformData[5] = geometry.vertexBuffer.vertexCount;
        uniformData[6] = 0;
        uniformData[7] = 0;
        gpuDevice.queue.writeBuffer(this.#uniformBuffer, 0, uniformData as BufferSource);
        computePassEncoder.setPipeline(this.#computePipeline);
        computePassEncoder.setBindGroup(0, resources.bindGroup);
        const workgroupCount = Math.ceil(geometry.vertexBuffer.vertexCount / 64);
        computePassEncoder.dispatchWorkgroups(workgroupCount);
    }

    #initCommonCompute(redGPUContext: RedGPUContext) {
        const {gpuDevice} = redGPUContext;
        let cached = MORPH_COMPUTE_CACHE.get(gpuDevice);
        if (!cached) {
            const shaderModule = gpuDevice.createShaderModule({code: shaderCode});
            const pipeline = gpuDevice.createComputePipeline({
                layout: 'auto',
                compute: {
                    module: shaderModule,
                    entryPoint: 'main'
                }
            });
            cached = {shaderModule, pipeline};
            MORPH_COMPUTE_CACHE.set(gpuDevice, cached);
        }
        this.#computeShader = cached.shaderModule;
        this.#computePipeline = cached.pipeline;
        this.#animationDataListBuffer = redGPUContext.resourceManager.createManagedBuffer({
            size: this.aniDataAnimationInfo.dataList.length * 4,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
        });
        this.#uniformBuffer = redGPUContext.resourceManager.createManagedBuffer({
            size: 8 * 4,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        });
        gpuDevice.queue.writeBuffer(
            this.#animationDataListBuffer,
            0,
            this.aniDataAnimationInfo.dataList as BufferSource
        );
    }

    /**
     * [KO] 애니메이션 트랙과 관련된 모든 GPU 버퍼 및 캐시 리소스를 해제합니다.
     * [EN] Destroys all GPU buffers and cache resources associated with the animation track.
     */
    destroy() {
        if (this.#destroyed) return;
        this.#destroyed = true;
        if (this.#animationDataListBuffer) {
            try {
                this.#animationDataListBuffer.destroy();
            } catch (e) {
            }
            this.#animationDataListBuffer = null;
        }
        if (this.#uniformBuffer) {
            try {
                this.#uniformBuffer.destroy();
            } catch (e) {
            }
            this.#uniformBuffer = null;
        }
        for (const res of this.#meshResourcesMap.values()) {
            if (res.originBuffer) {
                try {
                    res.originBuffer.destroy();
                } catch (e) {
                }
            }
            if (res.morphInterleavedBuffer) {
                try {
                    res.morphInterleavedBuffer.destroy();
                } catch (e) {
                }
            }
        }
        this.#meshResourcesMap.clear();
        this.weightMeshes = [];
        this.#animationTargetMesh = null;
        this.#computeShader = null;
        this.#computePipeline = null;
        this.#timeAnimationInfo = null;
        this.#aniDataAnimationInfo = null;
        this.lastCachedItem = null;
    }

    #initMeshResources(redGPUContext: RedGPUContext, mesh: Mesh) {
        const {gpuDevice} = redGPUContext;
        const morphInfo = mesh.animationInfo.morphInfo;
        const geometry = mesh.geometry;
        if (!morphInfo) return;
        const origin = morphInfo.origin;
        if (!geometry || !origin || !this.#computePipeline || !this.#animationDataListBuffer || !this.#uniformBuffer) return;
        const vertexBuffer = geometry.vertexBuffer;
        const originBuffer = redGPUContext.resourceManager.createManagedBuffer({
            size: origin.length * 4,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
        });
        const morphList = morphInfo.morphInfoDataList;
        let totalMorphFloats = 0;
        for (let i = 0, len = morphList.length; i < len; i++) {
            totalMorphFloats += morphList[i].interleaveData.length;
        }
        const morphInterleavedData = new Float32Array(totalMorphFloats);
        let writeOffset = 0;
        for (let i = 0, len = morphList.length; i < len; i++) {
            const src = morphList[i].interleaveData;
            morphInterleavedData.set(src, writeOffset);
            writeOffset += src.length;
        }
        const morphInterleavedBuffer = redGPUContext.resourceManager.createManagedBuffer({
            size: morphInterleavedData.byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
        });
        gpuDevice.queue.writeBuffer(originBuffer, 0, origin as BufferSource);
        gpuDevice.queue.writeBuffer(morphInterleavedBuffer, 0, morphInterleavedData);
        const bindGroup = gpuDevice.createBindGroup({
            layout: this.#computePipeline.getBindGroupLayout(0),
            entries: [
                {binding: 0, resource: {buffer: this.#animationDataListBuffer}},
                {binding: 1, resource: {buffer: this.#uniformBuffer}},
                {binding: 2, resource: {buffer: vertexBuffer.gpuBuffer}},
                {binding: 3, resource: {buffer: originBuffer}},
                {binding: 4, resource: {buffer: morphInterleavedBuffer}}
            ]
        });
        this.#meshResourcesMap.set(mesh, {
            bindGroup,
            originBuffer,
            morphInterleavedBuffer
        });
    }
}

Object.freeze(AniTrack_GLTF);
export default AniTrack_GLTF
