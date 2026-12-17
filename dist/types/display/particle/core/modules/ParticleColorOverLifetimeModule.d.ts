import RedGPUContext from "../../../../context/RedGPUContext";
import DataTexture from "../../../../resources/texture/DataTexture";
/**
 * [KO] `ParticleColorOverLifetimeModule`의 색상/알파 그라디언트 정지점(Stop) 인터페이스입니다.
 * [EN] Color/alpha gradient stop interface for `ParticleColorOverLifetimeModule`.
 * @category Particle
 */
export interface ParticleColorStop {
    /**
     * [KO] 정규화 수명 위치 (`0.0 ~ 1.0`)
     * [EN] Normalized lifetime position (`0.0 ~ 1.0`)
     */
    time: number;
    /**
     * [KO] RGBA 색상 값 (각 채널 `0.0 ~ 1.0`)
     * [EN] RGBA color channels (`0.0 ~ 1.0` each)
     */
    color: [number, number, number, number];
}
/**
 * [KO] 색상/알파 정지점 배열을 1D RGBA8 LUT(`Uint8Array`)로 선형 보간 베이킹합니다.
 * [EN] Bakes an array of color/alpha gradient stops into a 1D RGBA8 LUT (`Uint8Array`) using linear interpolation.
 *
 * @param stops -
 * [KO] 색상 정지점 배열
 * [EN] Array of gradient color stops
 * @param target -
 * [KO] 출력 대상 `Uint8Array` (`width * 4` 바이트 이상)
 * [EN] Target `Uint8Array` (at least `width * 4` bytes)
 * @param width -
 * [KO] LUT 가로 해상도 (기본값: `64`)
 * [EN] Horizontal LUT resolution (default: `64`)
 */
export declare const bakeColorGradientToLUT: (stops: ParticleColorStop[], target: Uint8Array, width?: number) => void;
/**
 * [KO] 파티클 수명 진행률(`0 ~ 1`)에 따른 다중 색상/알파 변화를 64×1 `DataTexture` 1D LUT로 관리하는 모듈입니다.
 * [EN] Module that manages multi-stop particle color and alpha transitions over lifetime using a 64×1 `DataTexture` 1D LUT.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] 올바른 접근 방법
 * // [EN] Correct access method
 * emitter.colorOverLifetime.setGradient([
 *     { time: 0.0, color: [1, 1, 1, 1] },
 *     { time: 1.0, color: [1, 0.2, 0, 0] },
 * ]);
 * ```
 *
 * @category Particle
 */
declare class ParticleColorOverLifetimeModule {
    #private;
    constructor(redGPUContext: RedGPUContext, onTextureChanged: () => void);
    /**
     * [KO] Color over Lifetime LUT 활성화 여부를 조회하거나 설정합니다.
     * [EN] Gets or sets whether the Color over Lifetime LUT is enabled.
     */
    get enabled(): boolean;
    set enabled(value: boolean);
    /**
     * [KO] 현재 설정된 그라디언트 정지점 목록의 사본을 반환합니다.
     * [EN] Returns a shallow copy of the current gradient stops.
     */
    get stops(): ParticleColorStop[];
    /**
     * [KO] 활성화 상태일 때 GPU Fragment Shader에 바인딩되는 64×1 `DataTexture`를 반환합니다. 비활성화 시 `null`을 반환합니다.
     * [EN] Returns the 64×1 `DataTexture` bound to the Fragment Shader when enabled, or `null` when disabled.
     */
    get dataTexture(): DataTexture | null;
    /**
     * [KO] 수명별 색상/알파 그라디언트 정지점을 설정하고 64×1 `DataTexture` LUT를 Zero-GC로 갱신합니다. 호출 시 자동으로 활성화됩니다.
     * [EN] Sets the lifetime color/alpha gradient stops and updates the 64×1 `DataTexture` LUT with Zero-GC. Automatically enables the module.
     *
     * @param stops -
     * [KO] `{ time: 0..1, color: [r, g, b, a] }` 배열
     * [EN] Array of `{ time: 0..1, color: [r, g, b, a] }` stops
     */
    setGradient(stops: ParticleColorStop[]): void;
    /**
     * [KO] 할당된 1D LUT `DataTexture` 리소스를 해제합니다.
     * [EN] Releases the allocated 1D LUT `DataTexture` resource.
     */
    destroy(): void;
}
export default ParticleColorOverLifetimeModule;
