export const DEFAULT_HISTORY_LIMIT = 100;

/**
 * [KO] 기존 히스토리 배열을 변이하지 않고 새 값을 추가한 불변 배열을 반환합니다.
 * [EN] Returns a new immutable history array with the value appended, capped at maxLength.
 */
export const appendHistory = (
    prev: readonly number[],
    value: number,
    maxLength: number = DEFAULT_HISTORY_LIMIT
): number[] => {
    if (maxLength <= 0) return [];
    const sliceStart = prev.length >= maxLength ? prev.length - (maxLength - 1) : 0;
    const next = prev.slice(sliceStart);
    next.push(value);
    return next;
};
