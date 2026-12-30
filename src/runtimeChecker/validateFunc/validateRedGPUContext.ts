import type RedGPUContext from "../../context/RedGPUContext";
import consoleAndThrowError from "../../utils/consoleAndThrowError";

/**
 * [KO] 값이 `RedGPUContext` 인스턴스인지 식별 플래그(`isRedGPUContext`) 및 생성자 이름으로 검증하며, 실패 시 예외를 발생시킵니다.
 * [EN] Validates that the value is a `RedGPUContext` instance via its `isRedGPUContext` flag and constructor name fallback, throwing an exception on failure.
 *
 * ### Example
 * ```typescript
 * RedGPU.RuntimeChecker.validateRedGPUContext(redGPUContext);
 * ```
 *
 * @param value -
 * [KO] 검증할 객체
 * [EN] Object to validate
 * @returns
 * [KO] RedGPUContext 인스턴스이면 true
 * [EN] True if the value is a RedGPUContext instance
 * @throws
 * [KO] `RedGPUContext` 인스턴스가 아닌 경우 `Error` 발생
 * [EN] Throws `Error` if the value is not a `RedGPUContext` instance
 * @category Validation
 */
const validateRedGPUContext = (value: unknown): value is RedGPUContext => {
    const isObject = typeof value === 'object' && value !== null;
    const isContext = isObject && (
        ('isRedGPUContext' in value && value.isRedGPUContext === true) ||
        value.constructor?.name === 'RedGPUContext'
    );
    if (!isContext) {
        const constructorName = value != null ? Object.getPrototypeOf(value)?.constructor?.name : undefined;
        const errorMsg = `from ${constructorName} : requires a RedGPUContext instance, but received : ${value}`
        consoleAndThrowError(errorMsg)
        return false
    }
    return true
}
export default validateRedGPUContext;