import ColorRGBA from "../../color/ColorRGBA";
import LightManager from "../../light/LightManager";
import ShadowManager from "../../shadow/ShadowManager";
import WindManager from "../../wind/WindManager";
import {IPhysicsEngine} from "../../physics/IPhysicsEngine";
import consoleAndThrowError from "../../utils/consoleAndThrowError";
import Object3DContainer from "../mesh/core/Object3DContainer";
import Landscape from "../../landscape/Landscape";
import type Lake from "../../water/Lake";
import SoundListener from "../../sound/SoundListener";

/**
 * [KO] View에서 렌더링할 장면(Scene) 공간을 정의하는 루트 컨테이너 클래스입니다.
 * [EN] Root container class that defines the scene space to be rendered in a View.
 *
 * [KO] 조명(LightManager), 그림자(ShadowManager), 바람(WindManager), 물리 엔진(IPhysicsEngine), 사운드 리스너(SoundListener), 지형(Landscape), 수체(Lake) 및 3D 디스플레이 객체 계층을 통합 관리합니다.
 * [EN] Integrates and manages lighting (LightManager), shadows (ShadowManager), wind (WindManager), physics engine (IPhysicsEngine), sound listener (SoundListener), terrain (Landscape), water bodies (Lake), and the 3D display object hierarchy.
 *
 * ### Example
 * ```typescript
 * const scene = new RedGPU.Display.Scene();
 * scene.useBackgroundColor = true;
 * scene.backgroundColor.setColorByHEX('#111111');
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/scene/"></iframe>
 *
 * @see [Scene example](/RedGPU/examples/3d/scene/)
 * @category Scene
 */
class Scene extends Object3DContainer {
    #backgroundColor: ColorRGBA = new ColorRGBA()
    #useBackgroundColor: boolean = false
    #lightManager: LightManager = new LightManager()
    #shadowManager: ShadowManager = new ShadowManager()
    #windManager: WindManager | null = new WindManager(this)
    #physicsEngine: IPhysicsEngine | null = null
    #soundListener: SoundListener | null = null
    #destroyed: boolean = false

    #landscape: Landscape | null = null;
    #waterChildren: Lake[] = []

    /**
     * [KO] Scene 인스턴스를 생성합니다.
     * [EN] Creates a Scene instance.
     */
    constructor() {
        super();
    }

    /**
     * [KO] 씬의 조명을 관리하는 LightManager 인스턴스를 반환합니다.
     * [EN] Returns the LightManager instance that manages the lights of the scene.
     *
     * @returns
     * [KO] LightManager 인스턴스
     * [EN] LightManager instance
     */
    get lightManager(): LightManager {
        return this.#lightManager;
    }

    /**
     * [KO] 씬의 그림자를 관리하는 ShadowManager 인스턴스를 반환합니다.
     * [EN] Returns the ShadowManager instance that manages the shadows of the scene.
     *
     * @returns
     * [KO] ShadowManager 인스턴스
     * [EN] ShadowManager instance
     */
    get shadowManager(): ShadowManager {
        return this.#shadowManager;
    }

    /**
     * [KO] 씬의 바람 물리 환경을 총괄하는 WindManager 인스턴스를 반환합니다.
     * [EN] Returns the WindManager instance governing the scene's atmospheric wind physics.
     *
     * @returns
     * [KO] WindManager 인스턴스
     * [EN] WindManager instance
     * @throws
     * [KO] 씬이 이미 파기된 경우 에러 발생
     * [EN] Throws an error if the scene has been destroyed
     */
    get windManager(): WindManager {
        if (!this.#windManager) throw new Error('Scene has been destroyed.');
        return this.#windManager;
    }

    /**
     * [KO] 씬에 적용된 물리 엔진 인스턴스를 가져오거나 설정합니다.
     * [EN] Gets or sets the physics engine instance applied to the scene.
     *
     * @returns
     * [KO] 물리 엔진(IPhysicsEngine) 인스턴스
     * [EN] Physics engine (IPhysicsEngine) instance
     */
    get physicsEngine(): IPhysicsEngine | null {
        return this.#physicsEngine;
    }

    set physicsEngine(value: IPhysicsEngine | null) {
        this.#physicsEngine = value;
    }

    /**
     * [KO] 씬에 활성화된 `SoundListener`가 존재하는지 여부를 반환합니다. (지연 생성을 트리거하지 않음)
     * [EN] Returns whether this scene has an active `SoundListener` without triggering lazy creation.
     *
     * @returns
     * [KO] 활성화된 `SoundListener` 존재 여부
     * [EN] Whether an active `SoundListener` exists
     */
    get hasSoundListener(): boolean {
        return this.#soundListener !== null && !this.#soundListener.destroyed;
    }

    /**
     * [KO] 씬의 3D 공간 사운드 리스너(`SoundListener`)를 반환합니다. 미존재 시 최초 접근 시점에 자동 지연 생성합니다.
     * [EN] Returns the 3D spatial `SoundListener` for this scene, lazily creating one on first access.
     *
     * @returns
     * [KO] `SoundListener` 인스턴스
     * [EN] `SoundListener` instance
     * @throws
     * [KO] 씬이 이미 파기된 경우 에러 발생
     * [EN] Throws an error if the scene has been destroyed
     */
    get soundListener(): SoundListener {
        if (this.#destroyed) {
            consoleAndThrowError('Scene has been destroyed.');
        }
        if (!this.#soundListener || this.#soundListener.destroyed) {
            this.#soundListener = new SoundListener();
        }
        return this.#soundListener;
    }

    /**
     * [KO] 씬의 배경 색상을 나타내는 ColorRGBA 인스턴스를 가져오거나 설정합니다.
     * [EN] Gets or sets the ColorRGBA instance representing the background color of the scene.
     *
     * @returns
     * [KO] 배경 색상(ColorRGBA) 인스턴스
     * [EN] Background color (ColorRGBA) instance
     * @throws
     * [KO] `ColorRGBA` 인스턴스가 아닌 값을 설정할 경우 에러 발생
     * [EN] Throws an error if the assigned value is not a `ColorRGBA` instance
     */
    get backgroundColor(): ColorRGBA {
        return this.#backgroundColor;
    }

    set backgroundColor(value: ColorRGBA) {
        if (!(value instanceof ColorRGBA)) consoleAndThrowError('allow only ColorRGBA instance')
        this.#backgroundColor = value;
    }

    /**
     * [KO] 씬의 배경 색상 사용 여부를 가져오거나 설정합니다.
     * [EN] Gets or sets whether to use the background color of the scene.
     *
     * @returns
     * [KO] 배경 색상 사용 여부
     * [EN] Whether background color is used
     */
    get useBackgroundColor(): boolean {
        return this.#useBackgroundColor;
    }

    set useBackgroundColor(value: boolean) {
        this.#useBackgroundColor = value;
    }

    /**
     * [KO] 씬에 바인딩된 지형(Landscape) 객체를 가져오거나 설정합니다. `null` 전달 시 지형이 해제됩니다.
     * [EN] Gets or sets the Landscape terrain object bound to the scene. Passing `null` unbinds the terrain.
     *
     * @returns
     * [KO] 바인딩된 Landscape 인스턴스 또는 `null`
     * [EN] Bound Landscape instance or `null`
     * @throws
     * [KO] `Landscape` 인스턴스 또는 `null`이 아닌 값을 설정할 경우 에러 발생
     * [EN] Throws an error if the assigned value is not a `Landscape` instance or `null`
     */
    get landscape(): Landscape | null {
        return this.#landscape;
    }

    set landscape(val: Landscape | null) {
        if (val !== null && !(val instanceof Landscape)) {
            consoleAndThrowError('allow only Landscape instance or null.');
        }
        this.#landscape = val;
    }

    /**
     * [KO] 씬에 바인딩된 수체(Lake) 객체 리스트를 반환합니다.
     * [EN] Returns the list of Lake objects bound to the scene.
     *
     * @returns
     * [KO] 등록된 Lake 인스턴스 배열
     * [EN] Array of registered Lake instances
     */
    get waterChildren(): Lake[] {
        return this.#waterChildren;
    }

    /**
     * [KO] 수체 객체(Lake)를 씬 수체 리스트에 등록하고 자식 노드로 추가합니다.
     * [EN] Registers a Lake object to the scene water list and adds it as a child node.
     *
     * @param water -
     * [KO] 등록할 Lake 인스턴스
     * [EN] Lake instance to register
     * @throws
     * [KO] 유효한 `Lake` 인스턴스가 아닌 경우 에러 발생
     * [EN] Throws an error if the argument is not a valid `Lake` instance
     */
    addWater(water: Lake): void {
        this.#checkWaterInstance(water);
        if (!this.#waterChildren.includes(water)) {
            this.#waterChildren.push(water);
            if (!this.children.includes(water)) {
                this.addChild(water);
            }
        }
    }

    /**
     * [KO] 씬에서 수체 객체(Lake)를 제거합니다.
     * [EN] Removes a Lake object from the scene.
     *
     * @param water -
     * [KO] 제거할 Lake 인스턴스
     * [EN] Lake instance to remove
     * @throws
     * [KO] 유효한 `Lake` 인스턴스가 아닌 경우 에러 발생
     * [EN] Throws an error if the argument is not a valid `Lake` instance
     */
    removeWater(water: Lake): void {
        this.#checkWaterInstance(water);
        const index = this.#waterChildren.indexOf(water);
        if (index > -1) {
            this.#waterChildren.splice(index, 1);
            this.removeChild(water);
        }
    }

    #checkWaterInstance(target: Lake) {
        if (!target || !target.isWater) {
            consoleAndThrowError('allow only Lake instance.');
        }
    }

    /**
     * [KO] 씬과 내부 관리 리소스를 해제하고 파괴합니다.
     * [EN] Releases and destroys the scene and its internal managed resources.
     */
    override destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        super.destroy();
        if (this.#lightManager) {
            this.#lightManager.destroy?.();
        }
        if (this.#shadowManager) {
            this.#shadowManager.destroy?.();
        }
        if (this.#physicsEngine) {
            this.#physicsEngine.destroy?.();
            this.#physicsEngine = null;
        }
        if (this.#soundListener) {
            this.#soundListener.destroy();
            this.#soundListener = null;
        }
        this.#landscape = null;
        this.#waterChildren.length = 0;
        this.#windManager = null;
    }
}

Object.freeze(Scene);
export default Scene;
