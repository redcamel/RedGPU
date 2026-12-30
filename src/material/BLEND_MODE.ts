import GPU_BLEND_FACTOR from "../gpuConst/GPU_BLEND_FACTOR";
import GPU_BLEND_OPERATION from "../gpuConst/GPU_BLEND_OPERATION";

/**
 * [KO] 2D 객체 및 머티리얼 합성 시 사용되는 블렌드 모드 상수입니다.
 * [EN] Blend mode constants used when compositing 2D objects and materials.
 *
 * ### Example
 * ```typescript
 * sprite2D.blendMode = RedGPU.Material.BLEND_MODE.MULTIPLY;
 * ```
 *
 * @see [2D BlendMode basic example](/RedGPU/examples/2d/blendMode/basic/)
 * @category Material
 */
export const BLEND_MODE = {
    /**
     * [KO] 기본 블렌드 모드 (0)
     * [EN] Normal blend mode (0)
     */
    NORMAL: 0,
    /**
     * [KO] 곱하기(Multiply) 블렌드 모드 (1)
     * [EN] Multiply blend mode (1)
     */
    MULTIPLY: 1,
    /**
     * [KO] 밝게(Lighten) 블렌드 모드 (2)
     * [EN] Lighten blend mode (2)
     */
    LIGHTEN: 2,
    /**
     * [KO] 스크린(Screen) 블렌드 모드 (3)
     * [EN] Screen blend mode (3)
     */
    SCREEN: 3,
    /**
     * [KO] 선형 닷지(Linear Dodge) 블렌드 모드 (4)
     * [EN] Linear Dodge blend mode (4)
     */
    LINEAR_DODGE: 4,
    /**
     * [KO] 빼기(Subtract) 블렌드 모드 (5)
     * [EN] Subtract blend mode (5)
     */
    SUBTRACT: 5,
    /**
     * [KO] 차이(Difference) 블렌드 모드 (6)
     * [EN] Difference blend mode (6)
     */
    DIFFERENCE: 6,
    /**
     * [KO] 제외(Exclusion) 블렌드 모드 (7)
     * [EN] Exclusion blend mode (7)
     */
    EXCLUSION: 7,
    /**
     * [KO] 어둡게(Darken) 블렌드 모드 (8)
     * [EN] Darken blend mode (8)
     */
    DARKEN: 8,
    /**
     * [KO] 오버레이(Overlay) 블렌드 모드 (9)
     * [EN] Overlay blend mode (9)
     */
    OVERLAY: 9,
    /**
     * [KO] 하드 라이트(Hard Light) 블렌드 모드 (10)
     * [EN] Hard Light blend mode (10)
     */
    HARD_LIGHT: 10,
    /**
     * [KO] 소프트 라이트(Soft Light) 블렌드 모드 (11)
     * [EN] Soft Light blend mode (11)
     */
    SOFT_LIGHT: 11,
    /**
     * [KO] 컬러 닷지(Color Dodge) 블렌드 모드 (12)
     * [EN] Color Dodge blend mode (12)
     */
    COLOR_DODGE: 12,
    /**
     * [KO] 컬러 번(Color Burn) 블렌드 모드 (13)
     * [EN] Color Burn blend mode (13)
     */
    COLOR_BURN: 13,
    /**
     * [KO] 색조(Hue) 블렌드 모드 (14)
     * [EN] Hue blend mode (14)
     */
    HUE: 14,
    /**
     * [KO] 채도(Saturation) 블렌드 모드 (15)
     * [EN] Saturation blend mode (15)
     */
    SATURATION: 15,
    /**
     * [KO] 색상(Color) 블렌드 모드 (16)
     * [EN] Color blend mode (16)
     */
    COLOR: 16,
    /**
     * [KO] 명도(Luminosity) 블렌드 모드 (17)
     * [EN] Luminosity blend mode (17)
     */
    LUMINOSITY: 17,
} as const;

/**
 * [KO] BLEND_MODE 상수 값의 유니온 타입입니다.
 * [EN] Union type of BLEND_MODE constant values.
 * @category Material
 */
export type BLEND_MODE = typeof BLEND_MODE[keyof typeof BLEND_MODE];

/**
 * [KO] `BLEND_MODE` 숫자 값을 키 이름으로 O(1) 역조회하기 위한 불변 매핑 테이블입니다.
 * [EN] Immutable lookup table for O(1) reverse mapping from numeric `BLEND_MODE` values to key names.
 * @category Material
 */
export const BLEND_MODE_NAMES: Record<number, keyof typeof BLEND_MODE> = (() => {
    const map: Record<number, keyof typeof BLEND_MODE> = Object.create(null);
    for (const key in BLEND_MODE) {
        const typedKey = key as keyof typeof BLEND_MODE;
        map[BLEND_MODE[typedKey]] = typedKey;
    }
    return Object.freeze(map);
})();

const STANDARD_ALPHA_BLEND: GPUBlendComponent = Object.freeze({
    operation: GPU_BLEND_OPERATION.ADD,
    srcFactor: GPU_BLEND_FACTOR.ONE,
    dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA,
});

const HARDWARE_BLEND_STATE_TABLE: Readonly<Record<number, GPUBlendState>> = Object.freeze({
    [BLEND_MODE.NORMAL]: Object.freeze({
        color: Object.freeze({
            operation: GPU_BLEND_OPERATION.ADD,
            srcFactor: GPU_BLEND_FACTOR.SRC_ALPHA,
            dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA,
        }),
        alpha: STANDARD_ALPHA_BLEND,
    }),
    [BLEND_MODE.MULTIPLY]: Object.freeze({
        color: Object.freeze({
            operation: GPU_BLEND_OPERATION.ADD,
            srcFactor: GPU_BLEND_FACTOR.DST,
            dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA,
        }),
        alpha: STANDARD_ALPHA_BLEND,
    }),
    [BLEND_MODE.LIGHTEN]: Object.freeze({
        color: Object.freeze({
            operation: GPU_BLEND_OPERATION.MAX,
            srcFactor: GPU_BLEND_FACTOR.ONE,
            dstFactor: GPU_BLEND_FACTOR.ONE,
        }),
        alpha: STANDARD_ALPHA_BLEND,
    }),
    [BLEND_MODE.SCREEN]: Object.freeze({
        color: Object.freeze({
            operation: GPU_BLEND_OPERATION.ADD,
            srcFactor: GPU_BLEND_FACTOR.ONE,
            dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC,
        }),
        alpha: STANDARD_ALPHA_BLEND,
    }),
    [BLEND_MODE.LINEAR_DODGE]: Object.freeze({
        color: Object.freeze({
            operation: GPU_BLEND_OPERATION.ADD,
            srcFactor: GPU_BLEND_FACTOR.SRC_ALPHA,
            dstFactor: GPU_BLEND_FACTOR.ONE,
        }),
        alpha: STANDARD_ALPHA_BLEND,
    }),
    [BLEND_MODE.SUBTRACT]: Object.freeze({
        color: Object.freeze({
            operation: GPU_BLEND_OPERATION.REVERSE_SUBTRACT,
            srcFactor: GPU_BLEND_FACTOR.SRC_ALPHA,
            dstFactor: GPU_BLEND_FACTOR.ONE,
        }),
        alpha: STANDARD_ALPHA_BLEND,
    }),
    [BLEND_MODE.DIFFERENCE]: Object.freeze({
        color: Object.freeze({
            operation: GPU_BLEND_OPERATION.SUBTRACT,
            srcFactor: GPU_BLEND_FACTOR.ONE,
            dstFactor: GPU_BLEND_FACTOR.ONE,
        }),
        alpha: STANDARD_ALPHA_BLEND,
    }),
    [BLEND_MODE.EXCLUSION]: Object.freeze({
        color: Object.freeze({
            operation: GPU_BLEND_OPERATION.ADD,
            srcFactor: GPU_BLEND_FACTOR.ONE_MINUS_DST,
            dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC,
        }),
        alpha: STANDARD_ALPHA_BLEND,
    }),
});

/**
 * [KO] Programmable 셰이더 블렌드 경로에서 사용하는 Replace `GPUBlendState`입니다.
 * [EN] Replace `GPUBlendState` used by the programmable shader blend path.
 * @category Material
 */
export const PROGRAMMABLE_REPLACE_BLEND_STATE: GPUBlendState = Object.freeze({
    color: Object.freeze({
        operation: GPU_BLEND_OPERATION.ADD,
        srcFactor: GPU_BLEND_FACTOR.ONE,
        dstFactor: GPU_BLEND_FACTOR.ZERO,
    }),
    alpha: Object.freeze({
        operation: GPU_BLEND_OPERATION.ADD,
        srcFactor: GPU_BLEND_FACTOR.ONE,
        dstFactor: GPU_BLEND_FACTOR.ZERO,
    }),
});

/**
 * [KO] 해당 `BLEND_MODE`가 2-Tier Programmable 셰이더 블렌드 경로를 사용하는지 여부를 반환합니다.
 * [EN] Returns whether the given `BLEND_MODE` uses the 2-Tier programmable shader blend path.
 *
 * @param mode -
 * [KO] `BLEND_MODE` 숫자 값
 * [EN] Numeric `BLEND_MODE` value
 * @returns
 * [KO] Programmable 셰이더 블렌드 필요 여부 (`NORMAL`, `LINEAR_DODGE`, `SUBTRACT`는 1-Pass Fast Path로 `false`)
 * [EN] Whether programmable shader blending is required (`false` for 1-Pass Fast Path modes: `NORMAL`, `LINEAR_DODGE`, `SUBTRACT`)
 * @category Material
 */
export const isProgrammableBlendMode = (mode: number): boolean => {
    return (
        mode !== BLEND_MODE.NORMAL &&
        mode !== BLEND_MODE.LINEAR_DODGE &&
        mode !== BLEND_MODE.SUBTRACT &&
        BLEND_MODE_NAMES[mode] !== undefined
    );
};

/**
 * [KO] 지정된 `BLEND_MODE` 숫자 값에 대응하는 불변 1-Pass 하드웨어 `GPUBlendState`를 반환합니다.
 * [EN] Returns the immutable 1-Pass hardware `GPUBlendState` corresponding to the given numeric `BLEND_MODE` value.
 *
 * @param mode -
 * [KO] `BLEND_MODE` 숫자 값
 * [EN] Numeric `BLEND_MODE` value
 * @returns
 * [KO] 대응하는 `GPUBlendState` (미등록 값인 경우 `NORMAL` 폴백)
 * [EN] Corresponding `GPUBlendState` (falls back to `NORMAL` if unregistered)
 * @category Material
 */
export const getHardwareBlendState = (mode: number): GPUBlendState => {
    return HARDWARE_BLEND_STATE_TABLE[mode] ?? HARDWARE_BLEND_STATE_TABLE[BLEND_MODE.NORMAL];
};

export default BLEND_MODE;
