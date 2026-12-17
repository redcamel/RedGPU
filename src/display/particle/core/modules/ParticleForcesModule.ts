/**
 * [KO] GPU 파티클의 3D Curl Noise 난류 및 씬 전역 바람(`WindManager`) 외력을 제어하는 컴포지션 모듈입니다.
 * [EN] Composition module controlling 3D Curl Noise turbulence and scene-wide `WindManager` forces for GPU particles.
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
 * emitter.forces.curlNoiseStrength = 4.0;
 * ```
 *
 * @category Particle
 */
class ParticleForcesModule {
    #curlNoiseStrength: number = 0;
    #curlNoiseFrequency: number = 0.35;
    #curlNoiseScrollSpeed: number = 0.4;
    #useWind: boolean = false;
    #windMultiplier: number = 1.0;

    /**
     * [KO] 3D Curl Noise 난류 가속도 강도(`0`이면 비활성화, 기본값: `0`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the 3D Curl Noise turbulence strength (`0` disables it, default: `0`).
     */
    get curlNoiseStrength(): number {
        return this.#curlNoiseStrength;
    }

    set curlNoiseStrength(value: number) {
        if (!Number.isFinite(value)) return;
        this.#curlNoiseStrength = Math.max(0, value);
    }

    /**
     * [KO] 3D Curl Noise 공간 주파수(클수록 촘촘한 소용돌이, 기본값: `0.35`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the 3D Curl Noise spatial frequency (higher = tighter eddies, default: `0.35`).
     */
    get curlNoiseFrequency(): number {
        return this.#curlNoiseFrequency;
    }

    set curlNoiseFrequency(value: number) {
        if (!Number.isFinite(value)) return;
        this.#curlNoiseFrequency = Math.max(0.001, value);
    }

    /**
     * [KO] 3D Curl Noise 시간 흐름 스크롤 속도(기본값: `0.4`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the 3D Curl Noise temporal scroll speed (default: `0.4`).
     */
    get curlNoiseScrollSpeed(): number {
        return this.#curlNoiseScrollSpeed;
    }

    set curlNoiseScrollSpeed(value: number) {
        if (!Number.isFinite(value)) return;
        this.#curlNoiseScrollSpeed = value;
    }

    /**
     * [KO] 씬의 `WindManager` 바람장 영향 수신 여부(기본값: `false`)를 조회하거나 설정합니다.
     * [EN] Gets or sets whether particles respond to the scene's `WindManager` (default: `false`).
     */
    get useWind(): boolean {
        return this.#useWind;
    }

    set useWind(value: boolean) {
        this.#useWind = Boolean(value);
    }

    /**
     * [KO] `WindManager` 바람 강도에 곱할 배율(기본값: `1.0`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the multiplier applied to `WindManager` strength (default: `1.0`).
     */
    get windMultiplier(): number {
        return this.#windMultiplier;
    }

    set windMultiplier(value: number) {
        if (!Number.isFinite(value)) return;
        this.#windMultiplier = Math.max(0, value);
    }
}

Object.freeze(ParticleForcesModule);
export default ParticleForcesModule;
