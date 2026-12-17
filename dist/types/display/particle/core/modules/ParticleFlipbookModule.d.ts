/**
 * [KO] 파티클 스프라이트 시트(Flipbook) 타일 격자(`columns × rows`), 재생 반복 횟수(`cycles`), 인접 2프레임 블렌딩(`useFrameBlend`)을 제어하는 모듈입니다.
 * [EN] Module controlling particle sprite sheet (Flipbook) grid (`columns × rows`), playback `cycles`, and 2-frame blending (`useFrameBlend`).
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
 * emitter.flipbook.set(4, 4, true);
 * ```
 *
 * @category Particle
 */
declare class ParticleFlipbookModule {
    #private;
    constructor(onChanged: () => void);
    /**
     * [KO] 스프라이트 시트 가로 타일 수 (`1 ~ 64`, 기본값: `1`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the number of horizontal tiles (`1 ~ 64`, default: `1`).
     */
    get columns(): number;
    set columns(value: number);
    /**
     * [KO] 스프라이트 시트 세로 타일 수 (`1 ~ 64`, 기본값: `1`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the number of vertical tiles (`1 ~ 64`, default: `1`).
     */
    get rows(): number;
    set rows(value: number);
    /**
     * [KO] 파티클 수명 동안 전체 프레임을 재생할 반복 횟수(`> 0`, 기본값: `1.0`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the number of full animation cycles over a particle's lifetime (`> 0`, default: `1.0`).
     */
    get cycles(): number;
    set cycles(value: number);
    /**
     * [KO] 인접한 2프레임 사이를 선형 보간하여 부드럽게 전환할지 여부(기본값: `true`)를 조회하거나 설정합니다.
     * [EN] Gets or sets whether to smoothly blend between adjacent frames (default: `true`).
     */
    get useFrameBlend(): boolean;
    set useFrameBlend(value: boolean);
    /**
     * [KO] Flipbook 격자와 블렌딩 옵션을 한 번에 설정합니다.
     * [EN] Configures Flipbook grid dimensions and blending options in a single call.
     *
     * @param columns -
     * [KO] 가로 타일 수 (`1 ~ 64`)
     * [EN] Horizontal tile count (`1 ~ 64`)
     * @param rows -
     * [KO] 세로 타일 수 (`1 ~ 64`)
     * [EN] Vertical tile count (`1 ~ 64`)
     * @param useFrameBlend -
     * [KO] 인접 프레임 블렌딩 여부 (기본값: `true`)
     * [EN] Whether to blend adjacent frames (default: `true`)
     * @param cycles -
     * [KO] 수명당 반복 횟수 (기본값: `1.0`)
     * [EN] Animation cycles per lifetime (default: `1.0`)
     */
    set(columns: number, rows: number, useFrameBlend?: boolean, cycles?: number): void;
}
export default ParticleFlipbookModule;
