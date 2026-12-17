/**
 * [KO] 파티클 이미터의 방출 속도(`rate`), 재생 길이(`duration`), 반복 여부(`loop`)를 제어하는 모듈입니다.
 * [EN] Module controlling particle emitter emission rate, duration, and looping behavior.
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
 * emitter.emission.rate = 300;
 * ```
 *
 * @category Particle
 */
class ParticleEmissionModule {
    #rate: number = 120;
    #duration: number = 5.0;
    #loop: boolean = true;

    /**
     * [KO] 초당 연속 방출할 파티클 개수(`>= 0`, 기본값: `120`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the continuous emission rate in particles per second (`>= 0`, default: `120`).
     */
    get rate(): number {
        return this.#rate;
    }

    set rate(value: number) {
        this.#rate = Math.max(value, 0);
    }

    /**
     * [KO] 방출 사이클의 지속 시간(초, `> 0`, 기본값: `5.0`)을 조회하거나 설정합니다. `loop`가 `false`일 때 이 시간 이후 연속 방출이 자동 중단됩니다.
     * [EN] Gets or sets the emission cycle duration in seconds (`> 0`, default: `5.0`). When `loop` is `false`, continuous emission stops after this duration.
     */
    get duration(): number {
        return this.#duration;
    }

    set duration(value: number) {
        this.#duration = Math.max(value, 0.001);
    }

    /**
     * [KO] `duration` 종료 후 방출을 무한 반복할지 여부(기본값: `true`)를 조회하거나 설정합니다.
     * [EN] Gets or sets whether emission loops indefinitely after `duration` (default: `true`).
     */
    get loop(): boolean {
        return this.#loop;
    }

    set loop(value: boolean) {
        this.#loop = Boolean(value);
    }
}

Object.freeze(ParticleEmissionModule);
export default ParticleEmissionModule;
