import type {WGSLStructMemberInfo} from "../../resources/wgslParser/core/WGSLParserTypes";

/**
 * [KO] WGSL 시스템 유니폼 구조체 멤버 오프셋에 맞춰 스칼라 값을 `Float32Array` 또는 `Uint32Array` 버퍼에 기록합니다.
 * [EN] Writes a scalar value to the `Float32Array` or `Uint32Array` buffer at the WGSL system uniform member offset.
 *
 * @param info -
 * [KO] 대상 WGSL 구조체 멤버 오프셋 및 뷰 정보
 * [EN] Target WGSL structure member offset and view information
 * @param uniformDataF32 -
 * [KO] 대상 `Float32Array` 유니폼 데이터 버퍼
 * [EN] Target `Float32Array` uniform data buffer
 * @param uniformDataU32 -
 * [KO] 대상 `Uint32Array` 유니폼 데이터 버퍼
 * [EN] Target `Uint32Array` uniform data buffer
 * @param value -
 * [KO] 기록할 스칼라 숫자 값
 * [EN] Scalar numeric value to write
 * @category Renderer
 */
export const writeSystemUniformScalar = (
    info: WGSLStructMemberInfo | undefined,
    uniformDataF32: Float32Array,
    uniformDataU32: Uint32Array,
    value: number
) => {
    if (!info || !info.View) return;
    const dataView = info.View === Float32Array ? uniformDataF32 : uniformDataU32;
    dataView[info.uniformOffset / info.View.BYTES_PER_ELEMENT] = value;
};

/**
 * [KO] WGSL 시스템 유니폼 구조체 멤버 오프셋에 맞춰 2차원 벡터(`x`, `y`)를 `Float32Array` 또는 `Uint32Array` 버퍼에 기록합니다.
 * [EN] Writes a 2D vector (`x`, `y`) to the `Float32Array` or `Uint32Array` buffer at the WGSL system uniform member offset.
 *
 * @param info -
 * [KO] 대상 WGSL 구조체 멤버 오프셋 및 뷰 정보
 * [EN] Target WGSL structure member offset and view information
 * @param uniformDataF32 -
 * [KO] 대상 `Float32Array` 유니폼 데이터 버퍼
 * [EN] Target `Float32Array` uniform data buffer
 * @param uniformDataU32 -
 * [KO] 대상 `Uint32Array` 유니폼 데이터 버퍼
 * [EN] Target `Uint32Array` uniform data buffer
 * @param x -
 * [KO] X 성분 값
 * [EN] X component value
 * @param y -
 * [KO] Y 성분 값
 * [EN] Y component value
 * @category Renderer
 */
export const writeSystemUniformVec2 = (
    info: WGSLStructMemberInfo | undefined,
    uniformDataF32: Float32Array,
    uniformDataU32: Uint32Array,
    x: number,
    y: number
) => {
    if (!info || !info.View) return;
    const dataView = info.View === Float32Array ? uniformDataF32 : uniformDataU32;
    const offset = info.uniformOffset / info.View.BYTES_PER_ELEMENT;
    dataView[offset] = x;
    dataView[offset + 1] = y;
};

/**
 * [KO] WGSL 시스템 유니폼 구조체 멤버 오프셋에 맞춰 배열 데이터를 `Float32Array` 또는 `Uint32Array` 버퍼에 기록합니다.
 * [EN] Writes array data to the `Float32Array` or `Uint32Array` buffer at the WGSL system uniform member offset.
 *
 * @param info -
 * [KO] 대상 WGSL 구조체 멤버 오프셋 및 뷰 정보
 * [EN] Target WGSL structure member offset and view information
 * @param uniformDataF32 -
 * [KO] 대상 `Float32Array` 유니폼 데이터 버퍼
 * [EN] Target `Float32Array` uniform data buffer
 * @param uniformDataU32 -
 * [KO] 대상 `Uint32Array` 유니폼 데이터 버퍼
 * [EN] Target `Uint32Array` uniform data buffer
 * @param value -
 * [KO] 기록할 숫자 배열 또는 TypedArray (`ArrayLike<number>`)
 * [EN] Numeric array or TypedArray (`ArrayLike<number>`) to write
 * @category Renderer
 */
export const writeSystemUniformArray = (
    info: WGSLStructMemberInfo | undefined,
    uniformDataF32: Float32Array,
    uniformDataU32: Uint32Array,
    value: ArrayLike<number>
) => {
    if (!info || !info.View) return;
    const dataView = info.View === Float32Array ? uniformDataF32 : uniformDataU32;
    dataView.set(value, info.uniformOffset / info.View.BYTES_PER_ELEMENT);
};

/**
 * [KO] WGSL 시스템 유니폼 구조체 멤버 오프셋에 맞춰 `Float32Array` 또는 `Uint32Array` 버퍼에 값 목록을 기록합니다.
 * [EN] Writes a list of values into the `Float32Array` or `Uint32Array` buffer according to the WGSL system uniform structure member offsets.
 *
 * @param targetMembers -
 * [KO] 대상 WGSL 구조체 멤버 오프셋 및 뷰 정보
 * [EN] Target WGSL structure member offset and view information
 * @param uniformDataF32 -
 * [KO] 대상 `Float32Array` 유니폼 데이터 버퍼
 * [EN] Target `Float32Array` uniform data buffer
 * @param uniformDataU32 -
 * [KO] 대상 `Uint32Array` 유니폼 데이터 버퍼
 * [EN] Target `Uint32Array` uniform data buffer
 * @param valueList -
 * [KO] 업데이트할 키-값 쌍(`{ key: string, value: number | ArrayLike<number> }[]`) 목록
 * [EN] List of key-value pairs (`{ key: string, value: number | ArrayLike<number> }[]`) to update
 * @category Renderer
 */
const updateSystemUniformData = (
    targetMembers: Record<string, WGSLStructMemberInfo>,
    uniformDataF32: Float32Array,
    uniformDataU32: Uint32Array,
    valueList: { key: string, value: number | ArrayLike<number> }[]
) => {
    for (let i = 0, len = valueList.length; i < len; i++) {
        const entry = valueList[i];
        const info = targetMembers[entry.key];
        if (!info || !info.View) continue;
        const dataView = info.View === Float32Array ? uniformDataF32 : uniformDataU32;
        const offset = info.uniformOffset / info.View.BYTES_PER_ELEMENT;
        const val = entry.value;
        if (typeof val === 'number') {
            dataView[offset] = val;
        } else {
            dataView.set(val, offset);
        }
    }
}

export default updateSystemUniformData;
