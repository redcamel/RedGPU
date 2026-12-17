import RedGPUContext from "../../../../context/RedGPUContext";
import DataTexture from "../../../../resources/texture/DataTexture";

const COLOR_LUT_WIDTH = 64;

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

const clamp01 = (v: number): number => (v < 0 ? 0 : (v > 1 ? 1 : v));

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
export const bakeColorGradientToLUT = (
    stops: ParticleColorStop[],
    target: Uint8Array,
    width: number = COLOR_LUT_WIDTH
): void => {
    if (!stops || stops.length === 0) {
        target.fill(255);
        return;
    }

    const sorted = stops
        .map((s) => ({
            time: clamp01(s.time),
            color: s.color,
        }))
        .sort((a, b) => a.time - b.time);

    const lastIdx = sorted.length - 1;
    const invMax = width > 1 ? 1 / (width - 1) : 1;

    for (let x = 0; x < width; x++) {
        const u = x * invMax;
        let r: number;
        let g: number;
        let b: number;
        let a: number;

        if (u <= sorted[0].time || lastIdx === 0) {
            const c = sorted[0].color;
            r = c[0];
            g = c[1];
            b = c[2];
            a = c[3];
        } else if (u >= sorted[lastIdx].time) {
            const c = sorted[lastIdx].color;
            r = c[0];
            g = c[1];
            b = c[2];
            a = c[3];
        } else {
            let left = 0;
            while (left < lastIdx - 1 && sorted[left + 1].time < u) {
                left++;
            }
            const s0 = sorted[left];
            const s1 = sorted[left + 1];
            const span = s1.time - s0.time;
            const factor = span > 1e-6 ? (u - s0.time) / span : 0;
            r = s0.color[0] + (s1.color[0] - s0.color[0]) * factor;
            g = s0.color[1] + (s1.color[1] - s0.color[1]) * factor;
            b = s0.color[2] + (s1.color[2] - s0.color[2]) * factor;
            a = s0.color[3] + (s1.color[3] - s0.color[3]) * factor;
        }

        const offset = x * 4;
        target[offset] = Math.round(clamp01(r) * 255);
        target[offset + 1] = Math.round(clamp01(g) * 255);
        target[offset + 2] = Math.round(clamp01(b) * 255);
        target[offset + 3] = Math.round(clamp01(a) * 255);
    }
};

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
class ParticleColorOverLifetimeModule {
    #redGPUContext: RedGPUContext;
    #onTextureChanged: () => void;

    #enabled: boolean = false;
    #stops: ParticleColorStop[] = [
        {time: 0.0, color: [1.0, 1.0, 1.0, 1.0]},
        {time: 1.0, color: [1.0, 1.0, 1.0, 0.0]},
    ];
    #lutData: Uint8Array = new Uint8Array(COLOR_LUT_WIDTH * 4);
    #dataTexture: DataTexture | null = null;

    constructor(redGPUContext: RedGPUContext, onTextureChanged: () => void) {
        this.#redGPUContext = redGPUContext;
        this.#onTextureChanged = onTextureChanged;
        bakeColorGradientToLUT(this.#stops, this.#lutData, COLOR_LUT_WIDTH);
    }

    /**
     * [KO] Color over Lifetime LUT 활성화 여부를 조회하거나 설정합니다.
     * [EN] Gets or sets whether the Color over Lifetime LUT is enabled.
     */
    get enabled(): boolean {
        return this.#enabled;
    }

    set enabled(value: boolean) {
        const next = Boolean(value);
        if (this.#enabled === next) return;
        this.#enabled = next;
        if (next && !this.#dataTexture) {
            this.#ensureDataTexture();
        }
        this.#onTextureChanged();
    }

    /**
     * [KO] 현재 설정된 그라디언트 정지점 목록의 사본을 반환합니다.
     * [EN] Returns a shallow copy of the current gradient stops.
     */
    get stops(): ParticleColorStop[] {
        return this.#stops.map((s) => ({time: s.time, color: [s.color[0], s.color[1], s.color[2], s.color[3]]}));
    }

    /**
     * [KO] 활성화 상태일 때 GPU Fragment Shader에 바인딩되는 64×1 `DataTexture`를 반환합니다. 비활성화 시 `null`을 반환합니다.
     * [EN] Returns the 64×1 `DataTexture` bound to the Fragment Shader when enabled, or `null` when disabled.
     */
    get dataTexture(): DataTexture | null {
        return this.#enabled ? this.#dataTexture : null;
    }

    /**
     * [KO] 수명별 색상/알파 그라디언트 정지점을 설정하고 64×1 `DataTexture` LUT를 Zero-GC로 갱신합니다. 호출 시 자동으로 활성화됩니다.
     * [EN] Sets the lifetime color/alpha gradient stops and updates the 64×1 `DataTexture` LUT with Zero-GC. Automatically enables the module.
     *
     * @param stops -
     * [KO] `{ time: 0..1, color: [r, g, b, a] }` 배열
     * [EN] Array of `{ time: 0..1, color: [r, g, b, a] }` stops
     */
    setGradient(stops: ParticleColorStop[]): void {
        if (!stops || stops.length === 0) return;
        this.#stops = stops.map((s) => ({
            time: clamp01(s.time),
            color: [clamp01(s.color[0]), clamp01(s.color[1]), clamp01(s.color[2]), clamp01(s.color[3])],
        }));
        bakeColorGradientToLUT(this.#stops, this.#lutData, COLOR_LUT_WIDTH);

        const wasEnabled = this.#enabled;
        this.#enabled = true;

        if (!this.#dataTexture) {
            this.#ensureDataTexture();
            this.#onTextureChanged();
        } else {
            this.#dataTexture.updateData(this.#lutData);
            if (!wasEnabled) {
                this.#onTextureChanged();
            }
        }
    }

    /**
     * [KO] 할당된 1D LUT `DataTexture` 리소스를 해제합니다.
     * [EN] Releases the allocated 1D LUT `DataTexture` resource.
     */
    destroy(): void {
        if (this.#dataTexture) {
            this.#dataTexture.destroy();
            this.#dataTexture = null;
        }
        this.#enabled = false;
    }

    #ensureDataTexture(): void {
        if (this.#dataTexture) return;
        this.#dataTexture = new DataTexture(
            this.#redGPUContext,
            this.#lutData,
            COLOR_LUT_WIDTH,
            1,
            {
                format: 'rgba8unorm',
                useMipmap: false,
                label: 'PARTICLE_COLOR_OVER_LIFETIME_LUT',
            }
        );
    }
}

Object.freeze(ParticleColorOverLifetimeModule);
export default ParticleColorOverLifetimeModule;
