import ColorRGB from "../../color/ColorRGB";
import convertHexToRgb from "../../color/convertHexToRgb";
import DrawDebuggerPointLight from "../../display/drawDebugger/light/DrawDebuggerPointLight";
import RenderViewStateData from "../../display/view/core/RenderViewStateData";
import validatePositiveNumberRange from "../../runtimeChecker/validateFunc/validatePositiveNumberRange";
import validateUintRange from "../../runtimeChecker/validateFunc/validateUintRange";
import ABaseLight from "../core/ABaseLight";

/**
 * [KO] 한 점에서 모든 방향으로 균일하게 퍼져 나가는 점광원(Point Light) 클래스입니다. 설정된 반경(`radius`) 내에서 거리에 따라 빛의 세기가 감쇠합니다.
 * [EN] Point light class that emits light uniformly in all directions from a single point. Light intensity attenuates with distance within the configured `radius`.
 *
 * ### Example
 * ```typescript
 * const pointLight = new RedGPU.Light.PointLight('#ffcc00', 1000);
 * pointLight.setPosition(0, 5, 0);
 * pointLight.radius = 15;
 * scene.lightManager.addPointLight(pointLight);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/light/pointLight/"></iframe>
 *
 * @see [PointLight basic example](/RedGPU/examples/3d/light/pointLight/)
 * @see [PointLight performance example](/RedGPU/examples/3d/light/pointLightPerformance/)
 * @see [PointLight with GLTF example](/RedGPU/examples/3d/light/pointLightWithGltf/)
 * @category Light
 */
class PointLight extends ABaseLight {
    #radius: number = 10;
    #x: number = 0;
    #y: number = 0;
    #z: number = 0;
    #positionArray: [number, number, number] = [0, 0, 0];
    #lumen: number;
    #drawDebugger: DrawDebuggerPointLight | null = null;
    #castShadow: boolean = false;
    #shadowBias: number = 0.00005;
    #shadowMapSize: number = 512;

    /**
     * [KO] PointLight 인스턴스를 생성합니다.
     * [EN] Creates a PointLight instance.
     *
     * ### Example
     * ```typescript
     * const light = new RedGPU.Light.PointLight('#ffffff', 1000);
     * ```
     *
     * @param color -
     * [KO] 조명의 색상 (HEX 문자열, 기본값: `'#fff'`)
     * [EN] Light color (HEX string, default: `'#fff'`)
     * @param lumen -
     * [KO] 조명의 광속 (Lumen 단위, 기본값: `1000`)
     * [EN] Luminous flux of the light (in Lumens, default: `1000`)
     */
    constructor(color: string = '#fff', lumen: number = 1000) {
        super(new ColorRGB(...convertHexToRgb(color, true)));
        this.#lumen = lumen;
    }

    /**
     * [KO] 점광원의 광속(Lumen)을 가져오거나 설정합니다.
     * [EN] Gets or sets the luminous flux (Lumen) of the point light.
     *
     * @returns
     * [KO] 광속 값 (Lumen)
     * [EN] Luminous flux value (Lumen)
     */
    get lumen(): number {
        return this.#lumen;
    }

    set lumen(value: number) {
        this.#lumen = value;
    }

    /**
     * [KO] 광원의 월드 X 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the world X coordinate of the light source.
     *
     * @returns
     * [KO] X축 좌표
     * [EN] X-axis coordinate
     */
    get x(): number {
        return this.#x;
    }

    set x(value: number) {
        this.#x = value;
    }

    /**
     * [KO] 광원의 월드 Y 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the world Y coordinate of the light source.
     *
     * @returns
     * [KO] Y축 좌표
     * [EN] Y-axis coordinate
     */
    get y(): number {
        return this.#y;
    }

    set y(value: number) {
        this.#y = value;
    }

    /**
     * [KO] 광원의 월드 Z 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the world Z coordinate of the light source.
     *
     * @returns
     * [KO] Z축 좌표
     * [EN] Z-axis coordinate
     */
    get z(): number {
        return this.#z;
    }

    set z(value: number) {
        this.#z = value;
    }

    /**
     * [KO] 광원의 월드 위치 좌표(`[x, y, z]`)를 반환합니다.
     * [EN] Returns the world position coordinates (`[x, y, z]`) of the light source.
     *
     * @returns
     * [KO] 위치 좌표 튜플 (`[number, number, number]`)
     * [EN] Position coordinate tuple (`[number, number, number]`)
     */
    get position(): [number, number, number] {
        const out = this.#positionArray;
        out[0] = this.#x;
        out[1] = this.#y;
        out[2] = this.#z;
        return out;
    }

    /**
     * [KO] 빛이 도달하는 최대 감쇠 반경(`radius`)을 가져오거나 설정합니다.
     * [EN] Gets or sets the maximum attenuation radius (`radius`) of the light.
     *
     * @returns
     * [KO] 광원 반경
     * [EN] Light radius
     */
    get radius(): number {
        return this.#radius;
    }

    set radius(value: number) {
        this.#radius = value;
    }

    /**
     * [KO] 점광원의 그림자 투사 활성화 여부를 가져오거나 설정합니다. (기본값: `false`)
     * [EN] Gets or sets whether this point light casts shadows. (default: `false`)
     */
    get castShadow(): boolean {
        return this.#castShadow;
    }

    set castShadow(value: boolean) {
        this.#castShadow = Boolean(value);
    }

    /**
     * [KO] 점광원 그림자 뎁스 바이어스를 가져오거나 설정합니다. (기본값: `0.00005`)
     * [EN] Gets or sets the shadow depth bias for this point light. (default: `0.00005`)
     */
    get shadowBias(): number {
        return this.#shadowBias;
    }

    set shadowBias(value: number) {
        validatePositiveNumberRange(value, 0, 1);
        this.#shadowBias = value;
    }

    /**
     * [KO] Shadow Atlas 내 이 점광원의 각 면(6면)에 할당될 타일 해상도(px)를 가져오거나 설정합니다. (기본값: `512`, 범위 `128`~`2048`)
     * [EN] Gets or sets the Shadow Atlas tile resolution in pixels per cube face (6 faces) for this point light. (default: `512`, range `128`–`2048`)
     */
    get shadowMapSize(): number {
        return this.#shadowMapSize;
    }

    set shadowMapSize(value: number) {
        validateUintRange(value, 128, 2048);
        this.#shadowMapSize = value;
    }

    /**
     * [KO] 점광원의 시각적 디버거(`DrawDebuggerPointLight`) 인스턴스를 반환합니다.
     * [EN] Returns the visual debugger (`DrawDebuggerPointLight`) instance for the point light.
     *
     * @returns
     * [KO] 디버거 인스턴스 (`DrawDebuggerPointLight`) 또는 `null`
     * [EN] Debugger instance (`DrawDebuggerPointLight`) or `null`
     */
    get drawDebugger(): DrawDebuggerPointLight | null {
        return this.#drawDebugger;
    }

    /**
     * [KO] 배열(`[x, y, z]`)로 광원의 월드 위치를 설정합니다.
     * [EN] Sets the world position of the light source using a `[x, y, z]` array.
     *
     * ### Example
     * ```typescript
     * // [KO] 배열로 위치 설정
     * // [EN] Set position with an array
     * pointLight.setPosition([10, 5, -3]);
     * ```
     *
     * @param pos -
     * [KO] `[x, y, z]` 월드 좌표 배열
     * [EN] `[x, y, z]` world coordinate array
     */
    setPosition(pos: [number, number, number]): void;

    /**
     * [KO] X, Y, Z 좌표로 광원의 월드 위치를 설정합니다.
     * [EN] Sets the world position of the light source using X, Y, Z coordinates.
     *
     * ### Example
     * ```typescript
     * // [KO] 개별 좌표로 위치 설정
     * // [EN] Set position with individual coordinates
     * pointLight.setPosition(10, 5, -3);
     * ```
     *
     * @param x -
     * [KO] X축 좌표
     * [EN] X-axis coordinate
     * @param y -
     * [KO] Y축 좌표
     * [EN] Y-axis coordinate
     * @param z -
     * [KO] Z축 좌표
     * [EN] Z-axis coordinate
     */
    setPosition(x: number, y: number, z: number): void;

    setPosition(x: number | [number, number, number], y?: number, z?: number): void {
        if (Array.isArray(x)) {
            [this.#x, this.#y, this.#z] = x;
        } else {
            this.#x = x;
            if (y !== undefined) this.#y = y;
            if (z !== undefined) this.#z = z;
        }
    }

    /**
     * [KO] 디버거가 활성화된 경우 점광원 디버거 기즈모를 렌더링합니다.
     * [EN] Renders the point light debugger gizmo when the debugger is enabled.
     *
     * @param debugViewRenderState -
     * [KO] 현재 렌더링 뷰의 상태 데이터 (`RenderViewStateData`)
     * [EN] State data of the current render view (`RenderViewStateData`)
     */
    render(debugViewRenderState: RenderViewStateData) {
        if (this.enableDebugger) {
            if (!this.#drawDebugger) this.#drawDebugger = new DrawDebuggerPointLight(debugViewRenderState.view.redGPUContext, this);
            this.#drawDebugger.render(debugViewRenderState);
        }
    }
}

Object.freeze(PointLight);
export default PointLight;