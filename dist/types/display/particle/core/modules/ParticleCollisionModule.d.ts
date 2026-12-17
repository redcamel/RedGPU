import PARTICLE_COLLISION_MODE from "../../PARTICLE_COLLISION_MODE";
/**
 * [KO] GPU 파티클의 환경 충돌(`Plane` 바닥 반발·마찰·수명 감쇠)을 제어하는 컴포지션 모듈입니다.
 * [EN] Composition module controlling GPU particle environmental collision (`Plane` floor bounce, friction, and life loss).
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
 * emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
 * ```
 *
 * @category Particle
 */
declare class ParticleCollisionModule {
    #private;
    /**
     * [KO] 충돌 모드(`'none'` | `'plane'`, 기본값: `'none'`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the collision mode (`'none'` | `'plane'`, default: `'none'`).
     */
    get mode(): PARTICLE_COLLISION_MODE;
    set mode(value: PARTICLE_COLLISION_MODE);
    /**
     * [KO] `'plane'` 모드에서 충돌 바닥 평면의 Y 좌표(기본값: `0`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the floor plane Y coordinate in `'plane'` mode (default: `0`).
     */
    get planeY(): number;
    set planeY(value: number);
    /**
     * [KO] 충돌 시 반발 계수(`0..1`, 기본값: `0.5`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the restitution/bounce factor on collision (`0..1`, default: `0.5`).
     */
    get bounce(): number;
    set bounce(value: number);
    /**
     * [KO] 충돌 시 접선 방향 마찰 감쇠 계수(`0..1`, 기본값: `0.2`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the tangential friction damping factor on collision (`0..1`, default: `0.2`).
     */
    get friction(): number;
    set friction(value: number);
    /**
     * [KO] 1회 충돌 시 소모할 전체 수명 비율(`0..1`, 기본값: `0.0`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the fraction of total lifetime lost per collision (`0..1`, default: `0.0`).
     */
    get lifeLoss(): number;
    set lifeLoss(value: number);
}
export default ParticleCollisionModule;
