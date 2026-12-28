/**
 * [KO] 모든 버퍼 리소스가 상속하는 기본 추상 클래스(`ABaseBuffer`, `AUniformBaseBuffer`)를 제공합니다.
 * [EN] Provides the abstract base classes (`ABaseBuffer`, `AUniformBaseBuffer`) inherited by all buffer resources.
 * @packageDocumentation
 */
import ABaseBuffer from "./ABaseBuffer";
import AUniformBaseBuffer, {
    isUniformWriteValue,
    type UniformWriteTarget,
    type UniformWriteValue
} from "./AUniformBaseBuffer";

export {ABaseBuffer, AUniformBaseBuffer, isUniformWriteValue};
export type {UniformWriteTarget, UniformWriteValue};