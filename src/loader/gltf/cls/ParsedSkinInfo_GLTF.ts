import RedGPUContext from "../../../context/RedGPUContext";
import VertexBuffer from "../../../resources/buffer/vertexBuffer/VertexBuffer";
import IndexBuffer from "../../../resources/buffer/indexBuffer/IndexBuffer";
import Mesh from "../../../display/mesh/Mesh";
import ResourceManager from "../../../resources/core/resourceManager/ResourceManager";
import type {WGSLStorageBufferInfo} from "../../../resources/wgslParser/core/WGSLParserTypes";

const SKIN_LAYOUT_CACHE = new WeakMap<GPUDevice, {
    skinnerBindGroupLayout: GPUBindGroupLayout;
    pipelineLayout: GPUPipelineLayout;
    computePipelines: Map<string, GPUComputePipeline>;
}>();
const TEMP_UINT32_1 = new Uint32Array(1);

/**
 * [KO] glTF 스키닝 애니메이션을 위한 조인트, 역바인드 행렬 및 컴퓨트 파이프라인 리소스를 관리하는 내부 클래스입니다.
 * [EN] Internal class that manages joints, inverse bind matrices, and compute pipeline resources for glTF skinning animation.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category GLTF
 */
class ParsedSkinInfo_GLTF {
    /**
     * [KO] 스키닝에 참여하는 조인트 메쉬 배열
     * [EN] Array of joint meshes participating in skinning
     */
    joints: Mesh[] = []
    /**
     * [KO] 각 조인트의 역바인드 행렬(`Float32Array`) 배열
     * [EN] Array of inverse bind matrices (`Float32Array`) for each joint
     */
    inverseBindMatrices: Float32Array[] | null = null
    /**
     * [KO] 스켈레톤 루트 메쉬
     * [EN] Skeleton root mesh
     */
    skeletonMesh: Mesh | null
    /**
     * [KO] 정점 스토리지 메타 정보
     * [EN] Vertex storage meta information
     */
    vertexStorageInfo: WGSLStorageBufferInfo | undefined = undefined
    /**
     * [KO] 현재 프레임의 스키닝된 정점 데이터를 저장하는 GPU 버퍼
     * [EN] GPU buffer storing skinned vertex data for the current frame
     */
    vertexStorageBuffer: GPUBuffer | null = null
    /**
     * [KO] 이전 프레임의 스키닝된 정점 데이터를 저장하는 GPU 버퍼
     * [EN] GPU buffer storing skinned vertex data for the previous frame
     */
    prevVertexStorageBuffer: GPUBuffer | null = null
    /**
     * [KO] 대상 메쉬 노드의 글로벌 변환 역행렬
     * [EN] Inverse global transform matrix of the target mesh node
     */
    invertNodeGlobalTransform: Float32Array | null = null
    /**
     * [KO] 메쉬 정점에서 실제로 참조하는 조인트 인덱스 배열
     * [EN] Array of joint indices actually referenced by the mesh vertices
     */
    usedJoints: number[] | null = null
    /**
     * [KO] 컴퓨트 셰이더 워크그룹 크기
     * [EN] Compute shader workgroup size
     */
    WORK_SIZE: number = 64
    /**
     * [KO] 조인트 행렬 연산용 데이터 버퍼
     * [EN] Data buffer for joint matrix computation
     */
    jointData: Float32Array | null = null
    /**
     * [KO] 스키닝 유니폼 데이터를 저장하는 GPU 버퍼
     * [EN] GPU buffer storing skinning uniform data
     */
    uniformBuffer: GPUBuffer | null = null
    /**
     * [KO] 스키닝 연산용 컴퓨트 셰이더 모듈
     * [EN] Compute shader module for skinning calculation
     */
    computeShader: GPUShaderModule | null = null;
    /**
     * [KO] 스키닝 연산용 컴퓨트 파이프라인
     * [EN] Compute pipeline for skinning calculation
     */
    computePipeline: GPUComputePipeline | null = null;
    /**
     * [KO] 스키닝 리소스 바인드 그룹
     * [EN] Skinning resource bind group
     */
    bindGroup: GPUBindGroup | null = null;
    /**
     * [KO] 스키닝 바인드 그룹 레이아웃
     * [EN] Skinning bind group layout
     */
    skinnerBindGroupLayout: GPUBindGroupLayout | null = null;
    /**
     * [KO] 이전 프레임의 글로벌 정점 SSBO GPU 버퍼 참조
     * [EN] Reference to the previous frame's global vertex SSBO GPU buffer
     */
    prevGlobalVertexSSBOBuffer: GPUBuffer | null = null;

    /**
     * [KO] ParsedSkinInfo_GLTF 인스턴스를 생성합니다.
     * [EN] Creates a ParsedSkinInfo_GLTF instance.
     */
    constructor() {
        this.inverseBindMatrices = null;
        this.skeletonMesh = null;
    }

    /**
     * [KO] 대상 메쉬의 조인트 버퍼에서 실제로 사용되는 조인트 인덱스 목록을 추출합니다.
     * [EN] Extracts the list of joint indices actually used from the target mesh's joint buffer.
     *
     * @param mesh -
     * [KO] 조인트 정보를 추출할 대상 메쉬
     * [EN] Target mesh to extract joint information from
     * @returns
     * [KO] 사용된 조인트 인덱스 배열
     * [EN] Array of used joint indices
     */
    getUsedJointIndices(mesh: Mesh): number[] {
        const usedJoints = new Set<number>();
        const {jointBuffer} = mesh.animationInfo;
        if (!jointBuffer || !jointBuffer.data.length) return [];
        const data = jointBuffer.data;
        const len = data.length;
        const maxJoints = this.joints.length;
        for (let i = 0; i < len; i += 4) {
            const j0 = Math.floor(data[i]);
            if (j0 >= 0 && j0 < maxJoints) usedJoints.add(j0);
            const j1 = Math.floor(data[i + 1]);
            if (j1 >= 0 && j1 < maxJoints) usedJoints.add(j1);
            const j2 = Math.floor(data[i + 2]);
            if (j2 >= 0 && j2 < maxJoints) usedJoints.add(j2);
            const j3 = Math.floor(data[i + 3]);
            if (j3 >= 0 && j3 < maxJoints) usedJoints.add(j3);
        }
        return Array.from(usedJoints);
    }

    /**
     * [KO] 스키닝 연산을 위한 GPU 컴퓨트 파이프라인과 유니폼 버퍼를 생성하고 초기화합니다.
     * [EN] Creates and initializes the GPU compute pipeline and uniform buffer for skinning calculations.
     *
     * @param redGPUContext -
     * [KO] RedGPU 컨텍스트
     * [EN] RedGPU context
     * @param device -
     * [KO] WebGPU 디바이스
     * [EN] WebGPU device
     * @param vertexBuffer -
     * [KO] 원본 정점 버퍼
     * [EN] Source vertex buffer
     * @param weightBuffer -
     * [KO] 조인트 가중치 버퍼
     * [EN] Joint weight buffer
     * @param jointBuffer -
     * [KO] 조인트 인덱스 버퍼
     * [EN] Joint index buffer
     * @param mesh -
     * [KO] 스키닝 대상 메쉬
     * [EN] Target mesh for skinning
     */
    createCompute(
        redGPUContext: RedGPUContext,
        device: GPUDevice,
        vertexBuffer: VertexBuffer,
        weightBuffer: VertexBuffer,
        jointBuffer: IndexBuffer,
        mesh: Mesh,
    ) {
        const interleavedStruct = vertexBuffer.interleavedStruct;
        const stride = vertexBuffer.stride;
        const positionOffset = interleavedStruct.getAttributeOffset('aVertexPosition');
        const normalOffset = interleavedStruct.getAttributeOffset('aVertexNormal');
        const tangentOffset = interleavedStruct.define['aVertexTangent'] ? interleavedStruct.getAttributeOffset('aVertexTangent') : 0;

        const source = `
			#redgpu_include SYSTEM_UNIFORM;

			struct Uniforms {
			  meshSlotIndex:        u32,
			  searchJointIndexTable:    array<vec4<u32>, ${this.joints.length}>,
			  inverseBindMatrices:    array<mat4x4<f32>, ${this.joints.length}>,
			  
			  // 정점 레이아웃 메타데이터
			  vertexStride:   u32,
			  positionOffset: u32,
			  normalOffset:   u32,
			  tangentOffset:  u32,

			  jointSlotIndices:       array<vec4<u32>, ${Math.ceil((this.usedJoints?.length ?? 0) / 4)}>,
			  invertNodeGlobalTransform: mat4x4<f32>,
			};
			
			struct SkinnedVertex {
			  position: vec3<f32>,
			  normal:   vec3<f32>,
			  tangent:  vec4<f32>,
			  currentClipPos: vec4<f32>,
			};
			
			@group(1) @binding(0) var<storage, read>       vertexWeight:  array<vec4<f32>>;
			@group(1) @binding(1) var<storage, read>       vertexJoint:  array<vec4<u32>>;
			@group(1) @binding(2) var<storage, read_write> skinnedVertexBuffer:  array<SkinnedVertex>;
			@group(1) @binding(3) var<storage, read_write> prevSkinnedVertexBuffer:  array<vec4<f32>>;
			@group(1) @binding(4) var<uniform>             uniforms:          Uniforms;
			@group(1) @binding(5) var<storage, read>       originalVertices:  array<f32>;
			
			var<workgroup> sharedSkinMatrices: array<mat4x4<f32>, ${this.joints.length}>;

			@compute @workgroup_size(${this.WORK_SIZE},1,1)
			fn main(
			  @builtin(global_invocation_id) global_id: vec3<u32>,
			  @builtin(local_invocation_id) local_id: vec3<u32>
			) { 
			  // --- 1. 워크그룹 협력적 조인트 합성 행렬 계산 (1프레임/1워크그룹당 단 1번만 계산) ---
			  let jointCount = ${this.joints.length}u;
			  let localIdx = local_id.x;
			  
			  for (var i = localIdx; i < jointCount; i += ${this.WORK_SIZE}u) {
			    let localJointIdx = uniforms.searchJointIndexTable[i].x;
			    let jointModelMatrix = globalVertexSSBO[uniforms.jointSlotIndices[localJointIdx >> 2u][localJointIdx & 3u]].matrixList.modelMatrix;
			    let invBind = uniforms.inverseBindMatrices[i];
			    
			    // 합성 행렬 계산하여 공유 메모리에 보존 (메시 로컬 공간으로 직접 변환하여 대규모 좌표계 정밀도 소실 방지)
			    let localJointMatrix = uniforms.invertNodeGlobalTransform * jointModelMatrix;
			    sharedSkinMatrices[i] = localJointMatrix * invBind;
			  }
			  
			  // 모든 스레드가 공유 메모리 작성을 끝마칠 때까지 동기화 대기!
			  workgroupBarrier();

			  // --- 2. 버텍스 연산 시작 ---
			  let idx = global_id.x;
			  if (idx >= arrayLength(&vertexWeight)) {
			    return;
			  }
			
			  let weights = vertexWeight[idx];
			  let joints = vertexJoint[idx];
			  
			  // 1. 원본 버텍스 데이터 읽기
			  let baseIdx = idx * uniforms.vertexStride;
			  
			  let posIdx = baseIdx + uniforms.positionOffset;
			  let rawPos = vec3<f32>(
			    originalVertices[posIdx],
			    originalVertices[posIdx + 1u],
			    originalVertices[posIdx + 2u]
			  );
			  
			  let normalIdx = baseIdx + uniforms.normalOffset;
			  let rawNormal = vec3<f32>(
			    originalVertices[normalIdx],
			    originalVertices[normalIdx + 1u],
			    originalVertices[normalIdx + 2u]
			  );
			  
			  // 공유 메모리로부터 사전 계산된 합성 조인트 행렬들 가져와 가중치 합산 (정점당 단 1회의 합성 스킨 행렬 구축)
			  let skinMat = weights.x * sharedSkinMatrices[joints.x] +
			                weights.y * sharedSkinMatrices[joints.y] +
			                weights.z * sharedSkinMatrices[joints.z] +
			                weights.w * sharedSkinMatrices[joints.w];

			  var skinnedTangent = vec4<f32>(0.0, 0.0, 0.0, 1.0);
			  if (uniforms.tangentOffset != 0u) {
			    let tangentIdx = baseIdx + uniforms.tangentOffset;
			    let rawTangent = vec4<f32>(
			      originalVertices[tangentIdx],
			      originalVertices[tangentIdx + 1u],
			      originalVertices[tangentIdx + 2u],
			      originalVertices[tangentIdx + 3u]
			    );
			    
			    let skinnedTangentVec4 = skinMat * vec4<f32>(rawTangent.xyz, 0.0);
			    skinnedTangent = vec4<f32>(normalize(skinnedTangentVec4.xyz), rawTangent.w);
			  }

			  // --- 3. 정점 속성 변환 (순수 로컬 공간 연산 - 부동소수점 오차 제로) ---
			  let skinnedPos = skinMat * vec4<f32>(rawPos, 1.0);

			  // 3. 이전 프레임 결과 보존 (이전 프레임 클립 위치 계산 및 기록)
			  let prevModelMatrix = globalVertexSSBO[uniforms.meshSlotIndex].matrixList.prevModelMatrix;
			  let prevWorldPos = prevModelMatrix * vec4<f32>(skinnedVertexBuffer[idx].position, 1.0);
			  prevSkinnedVertexBuffer[idx] = systemUniforms.projection.prevNoneJitterProjectionViewMatrix * prevWorldPos;
			  
			  // 4. 스키닝 적용된 데이터 기록
			  var skinnedOut: SkinnedVertex;
			  skinnedOut.position = skinnedPos.xyz;
			  
			  let skinnedNormalVec4 = skinMat * vec4<f32>(rawNormal, 0.0);
			  skinnedOut.normal = normalize(skinnedNormalVec4.xyz);
			  
			  skinnedOut.tangent = skinnedTangent;
			  
			  // 현재 프레임의 클립 공간(Jitter 배제) 위치 사전 계산 및 기록!
			  let currentModelMatrix = globalVertexSSBO[uniforms.meshSlotIndex].matrixList.modelMatrix;
			  skinnedOut.currentClipPos = systemUniforms.projection.noneJitterProjectionViewMatrix * (currentModelMatrix * vec4<f32>(skinnedOut.position, 1.0));
			  
			  skinnedVertexBuffer[idx] = skinnedOut;
			}
    `;
        const usedJoints = this.usedJoints ?? [];
        const usedJointsLen = usedJoints.length;
        const jointSlotVec4Count = Math.ceil(usedJointsLen / 4);
        const skinCacheKey = `${this.joints.length}_${jointSlotVec4Count}_${this.WORK_SIZE}`;
        this.computeShader = redGPUContext.resourceManager.createGPUShaderModule(`calcSkinMatrix_${skinCacheKey}`, {code: source})

        const systemLayout = redGPUContext.resourceManager.getGPUBindGroupLayout(ResourceManager.PRESET_GPUBindGroupLayout_System);

        let cachedLayouts = SKIN_LAYOUT_CACHE.get(device);
        if (!cachedLayouts) {
            const skinnerBindGroupLayout = device.createBindGroupLayout({
                label: 'calcSkinMatrix_skinnerLayout',
                entries: [
                    {binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: {type: 'read-only-storage'}},
                    {binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: {type: 'read-only-storage'}},
                    {binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: {type: 'storage'}},
                    {binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: {type: 'storage'}},
                    {binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: {type: 'uniform'}},
                    {binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: {type: 'read-only-storage'}}
                ]
            });
            const pipelineLayout = device.createPipelineLayout({
                label: 'calcSkinMatrix_pipelineLayout',
                bindGroupLayouts: [systemLayout, skinnerBindGroupLayout]
            });
            cachedLayouts = {
                skinnerBindGroupLayout,
                pipelineLayout,
                computePipelines: new Map(),
            };
            SKIN_LAYOUT_CACHE.set(device, cachedLayouts);
        }
        this.skinnerBindGroupLayout = cachedLayouts.skinnerBindGroupLayout;

        let computePipeline = cachedLayouts.computePipelines.get(skinCacheKey);
        if (!computePipeline) {
            if (!this.computeShader) return;
            computePipeline = device.createComputePipeline({
                label: `calcSkinMatrix_${skinCacheKey}`,
                layout: cachedLayouts.pipelineLayout,
                compute: {
                    module: this.computeShader,
                    entryPoint: 'main',
                },
            });
            cachedLayouts.computePipelines.set(skinCacheKey, computePipeline);
        }
        this.computePipeline = computePipeline;

        const jointSlotIndicesNum = jointSlotVec4Count * 4;
        this.uniformBuffer = redGPUContext.resourceManager.createManagedBuffer({
            size: 16 + (this.joints.length * 4 * 4) + (this.joints.length * 16 * 4) + 16 + (jointSlotIndicesNum * 4) + 64,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        })

        TEMP_UINT32_1[0] = mesh.globalVertexSlotIndex;
        device.queue.writeBuffer(
            this.uniformBuffer,
            0,
            TEMP_UINT32_1
        )

        const searchJointIndexTableData = new Uint32Array(this.joints.length * 4);
        usedJoints.forEach((jointIdx, i) => {
            searchJointIndexTableData[jointIdx * 4] = i;
        });
        device.queue.writeBuffer(
            this.uniformBuffer,
            16,
            searchJointIndexTableData
        )

        const inverseBindMatrices = this.inverseBindMatrices;
        if (inverseBindMatrices) {
            const ibmCount = inverseBindMatrices.length;
            const flatInverseBind = new Float32Array(ibmCount * 16);
            for (let i = 0; i < ibmCount; i++) {
                flatInverseBind.set(inverseBindMatrices[i], i * 16);
            }
            device.queue.writeBuffer(
                this.uniformBuffer,
                16 + (this.joints.length * 16),
                flatInverseBind
            )
        }

        const layoutMetadata = new Uint32Array([stride, positionOffset, normalOffset, tangentOffset]);
        device.queue.writeBuffer(
            this.uniformBuffer,
            16 + (this.joints.length * 16) + (this.joints.length * 64),
            layoutMetadata
        )

        const jointSlotIndices = new Uint32Array(jointSlotIndicesNum);
        usedJoints.forEach((jointIdx, i) => {
            jointSlotIndices[i] = this.joints[jointIdx].globalVertexSlotIndex;
        });
        device.queue.writeBuffer(
            this.uniformBuffer,
            16 + (this.joints.length * 16) + (this.joints.length * 64) + 16,
            jointSlotIndices
        )

        this.updateBindGroup(
            redGPUContext,
            device,
            vertexBuffer,
            weightBuffer,
            jointBuffer,
        )
    }

    /**
     * [KO] 스키닝 컴퓨트 파이프라인의 바인드 그룹을 갱신합니다.
     * [EN] Updates the bind group for the skinning compute pipeline.
     *
     * @param redGPUContext -
     * [KO] RedGPU 컨텍스트
     * [EN] RedGPU context
     * @param device -
     * [KO] WebGPU 디바이스
     * [EN] WebGPU device
     * @param vertexBuffer -
     * [KO] 원본 정점 버퍼
     * [EN] Source vertex buffer
     * @param weightBuffer -
     * [KO] 조인트 가중치 버퍼
     * [EN] Joint weight buffer
     * @param jointBuffer -
     * [KO] 조인트 인덱스 버퍼
     * [EN] Joint index buffer
     */
    updateBindGroup(
        redGPUContext: RedGPUContext,
        device: GPUDevice,
        vertexBuffer: VertexBuffer,
        weightBuffer: VertexBuffer,
        jointBuffer: IndexBuffer,
    ) {
        if (!this.skinnerBindGroupLayout || !this.vertexStorageBuffer || !this.prevVertexStorageBuffer || !this.uniformBuffer) return;
        this.bindGroup = device.createBindGroup({
            layout: this.skinnerBindGroupLayout,
            entries: [
                {binding: 0, resource: {buffer: weightBuffer.gpuBuffer}},
                {binding: 1, resource: {buffer: jointBuffer.gpuBuffer}},
                {binding: 2, resource: {buffer: this.vertexStorageBuffer}},
                {binding: 3, resource: {buffer: this.prevVertexStorageBuffer}},
                {binding: 4, resource: {buffer: this.uniformBuffer}},
                {binding: 5, resource: {buffer: vertexBuffer.gpuBuffer}},
            ],
        });
        this.prevGlobalVertexSSBOBuffer = redGPUContext.globalVertexSSBO.gpuBuffer
    }

    /**
     * [KO] 스키닝 정보와 관련된 모든 GPU 버퍼 및 리소스를 해제합니다.
     * [EN] Destroys all GPU buffers and resources associated with the skinning information.
     */
    destroy() {
        if (this.uniformBuffer) {
            this.uniformBuffer.destroy();
            this.uniformBuffer = null;
        }
        if (this.vertexStorageBuffer) {
            this.vertexStorageBuffer.destroy();
            this.vertexStorageBuffer = null;
        }
        if (this.prevVertexStorageBuffer) {
            this.prevVertexStorageBuffer.destroy();
            this.prevVertexStorageBuffer = null;
        }
        this.computeShader = null;
        this.computePipeline = null;
        this.bindGroup = null;
        this.skinnerBindGroupLayout = null;
        this.prevGlobalVertexSSBOBuffer = null;

        this.joints = [];
        this.inverseBindMatrices = null;
        this.skeletonMesh = null;
        this.usedJoints = null;
        this.jointData = null;
    }
}

Object.freeze(ParsedSkinInfo_GLTF);
export default ParsedSkinInfo_GLTF;
