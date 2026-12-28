import type RedGPUContext from "../../context/RedGPUContext";
import type AUniformBaseBuffer from "../../resources/buffer/core/AUniformBaseBuffer";
import type {WGSLUniformBufferInfo} from "../../resources/wgslParser/core/WGSLParserTypes";

/**
 * [KO] `updateTargetUniform`이 기록할 수 있는 숫자 또는 숫자 배열 값 타입입니다.
 * [EN] Numeric or numeric array-like value type accepted by `updateTargetUniform`.
 *
 * @category DefineProperty
 */
export type UniformPropertyValue = number | ArrayLike<number>;

/**
 * [KO] `updateTargetUniform`이 유니폼 데이터를 갱신할 수 있는 대상 인스턴스 인터페이스입니다.
 * [EN] Target instance interface whose uniform data can be updated by `updateTargetUniform`.
 *
 * @category DefineProperty
 */
export interface UniformUpdateTarget {
    redGPUContext?: RedGPUContext;
    gpuRenderInfo?: {
        fragmentUniformInfo?: WGSLUniformBufferInfo | null;
        fragmentUniformBuffer?: AUniformBaseBuffer | null;
        vertexUniformInfo?: WGSLUniformBufferInfo | null;
        vertexUniformBuffer?: AUniformBaseBuffer | null;
    } | null;
    globalVertexSlotIndex?: number;
    globalFragmentSlotIndex?: number;
    isPBRMaterial?: boolean;
    isBuiltInMaterial?: boolean;
    isInstanceofMaterial?: boolean;
    isInstanceofPostEffect?: boolean;
    uniformsInfo?: WGSLUniformBufferInfo | null;
    uniformBuffer?: AUniformBaseBuffer | null;
}

const isNumericArrayLike = (value: unknown): value is ArrayLike<number> =>
    Array.isArray(value) || (ArrayBuffer.isView(value) && !(value instanceof DataView));

/**
 * [KO] 대상 객체(`Material`, `PostEffect` 등)의 유니폼 버퍼 또는 전역 SSBO 슬롯에 변경된 프로퍼티 값을 기록합니다.
 * [EN] Writes the updated property value to the uniform buffer or global SSBO slot of the target object (`Material`, `PostEffect`, etc.).
 *
 * @param target -
 * [KO] 유니폼 데이터를 갱신할 대상 인스턴스
 * [EN] Target instance whose uniform data will be updated
 * @param propertyKey -
 * [KO] 갱신할 유니폼 멤버의 프로퍼티 키 이름
 * [EN] Property key name of the uniform member to update
 * @param newValue -
 * [KO] 버퍼에 기록할 새 값
 * [EN] New value to write to the buffer
 * @category DefineProperty
 */
const updateTargetUniform = (target: UniformUpdateTarget, propertyKey: string, newValue: UniformPropertyValue) => {
    let targetUniformInfo: WGSLUniformBufferInfo | null | undefined;
    let targetUniformBuffer: AUniformBaseBuffer | null | undefined;
    const {gpuRenderInfo, redGPUContext} = target;
    if (!redGPUContext) return;
    const {globalVertexSSBO, globalFragmentSSBO_PBR, globalFragmentSSBO_BuiltIn, resourceManager} = redGPUContext;
    const {globalVertexSlotIndex, globalFragmentSlotIndex} = target;
    if (globalVertexSlotIndex !== undefined && globalVertexSlotIndex !== -1) {
        const memberInfo = resourceManager.GLOBAL_VERTEX_STRUCT.members[propertyKey];
        if (memberInfo) {
            const floatOffset = memberInfo.uniformOffset / 4;
            if (memberInfo.View === Uint32Array) {
                const uploadValue = isNumericArrayLike(newValue)
                    ? (newValue instanceof Uint32Array ? newValue : new Uint32Array(newValue))
                    : new Uint32Array([newValue]);
                globalVertexSSBO.updateUintData(
                    globalVertexSlotIndex, uploadValue, floatOffset
                );
            } else {
                const uploadValue = isNumericArrayLike(newValue)
                    ? (newValue instanceof Float32Array ? newValue : new Float32Array(newValue))
                    : new Float32Array([newValue]);
                globalVertexSSBO.updateFloatData(
                    globalVertexSlotIndex, uploadValue, floatOffset
                );
            }

            return
        }

    }

    if (globalFragmentSlotIndex !== undefined && globalFragmentSlotIndex !== -1) {
        const fragmentStruct = target.isPBRMaterial
            ? resourceManager.GLOBAL_FRAGMENT_STRUCT_PBR
            : target.isBuiltInMaterial
                ? resourceManager.GLOBAL_FRAGMENT_STRUCT_BUILT_IN
                : target.gpuRenderInfo?.fragmentUniformInfo;
        const members = fragmentStruct?.members;
        const targetFragmentUniformBuffer = target.isPBRMaterial ? globalFragmentSSBO_PBR : globalFragmentSSBO_BuiltIn;

        const memberInfo = members?.[propertyKey];
        if (memberInfo) {
            const floatOffset = memberInfo.uniformOffset / 4;
            if (memberInfo.View === Uint32Array) {
                const uploadValue = isNumericArrayLike(newValue)
                    ? (newValue instanceof Uint32Array ? newValue : new Uint32Array(newValue))
                    : new Uint32Array([newValue]);
                targetFragmentUniformBuffer.updateUintData(
                    globalFragmentSlotIndex, uploadValue, floatOffset
                );
            } else {
                const uploadValue = isNumericArrayLike(newValue)
                    ? (newValue instanceof Float32Array ? newValue : new Float32Array(newValue))
                    : new Float32Array([newValue]);
                targetFragmentUniformBuffer.updateFloatData(
                    globalFragmentSlotIndex, uploadValue, floatOffset
                );
            }

            return
        }

    }

    if (target.isInstanceofMaterial) {
        targetUniformInfo = gpuRenderInfo?.fragmentUniformInfo;
        targetUniformBuffer = gpuRenderInfo?.fragmentUniformBuffer;
    } else if (target.isInstanceofPostEffect) {
        targetUniformInfo = target.uniformsInfo;
        targetUniformBuffer = target.uniformBuffer;
    } else if (gpuRenderInfo?.vertexUniformInfo) {
        targetUniformInfo = gpuRenderInfo.vertexUniformInfo;
        targetUniformBuffer = gpuRenderInfo.vertexUniformBuffer;

    }

    if (targetUniformBuffer && targetUniformInfo && targetUniformInfo.members[propertyKey]) {
        targetUniformBuffer.writeOnlyBuffer(
            targetUniformInfo.members[propertyKey],
            newValue
        );
    }
}
export default updateTargetUniform
