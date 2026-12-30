import ColorRGB from "../../color/ColorRGB";
import convertHexToRgb from "../../color/convertHexToRgb";
import validateNumber from "../../runtimeChecker/validateFunc/validateNumber";
import validatePositiveNumberRange from "../../runtimeChecker/validateFunc/validatePositiveNumberRange";
import consoleAndThrowError from "../../utils/consoleAndThrowError";
import ABaseLight from "../core/ABaseLight";

const resolveColorRGB = (value: string | ColorRGB): ColorRGB => {
    if (value instanceof ColorRGB) return value;
    return new ColorRGB(...convertHexToRgb(value, true));
};

/**
 * [KO] 하늘(`skyColor`)과 지면(`groundColor`) 두 가지 색상을 표면 법선에 따라 부드럽게 블렌딩해 야외·스튜디오 입체감을 부여하는 반구 환경광(Hemisphere Light) 클래스입니다.
 * [EN] Hemisphere light class that smoothly blends sky (`skyColor`) and ground (`groundColor`) colors by surface normal to add natural outdoor/studio depth without IBL.
 *
 * ### Example
 * ```typescript
 * const hemisphereLight = new RedGPU.Light.HemisphereLight('#87CEEB', '#4A3728', 50);
 * scene.lightManager.hemisphereLight = hemisphereLight;
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/light/hemisphereLight/"></iframe>
 *
 * @see [HemisphereLight example](/RedGPU/examples/3d/light/hemisphereLight/)
 * @category Light
 */
class HemisphereLight extends ABaseLight {
    #groundColor: ColorRGB;
    #lux: number;
    #directionX: number = 0;
    #directionY: number = 1;
    #directionZ: number = 0;
    #directionArray: [number, number, number] = [0, 1, 0];
    #elevation: number = 90;
    #azimuth: number = 0;

    /**
     * [KO] 새로운 `HemisphereLight` 인스턴스를 생성합니다.
     * [EN] Creates a new `HemisphereLight` instance.
     *
     * @param skyColor -
     * [KO] 하늘(위쪽) 색상 (`HEX` 문자열 또는 `ColorRGB`, 기본값: `'#87CEEB'`)
     * [EN] Sky (upper hemisphere) color (`HEX` string or `ColorRGB`, default: `'#87CEEB'`)
     * @param groundColor -
     * [KO] 지면(아래쪽) 반사 색상 (`HEX` 문자열 또는 `ColorRGB`, 기본값: `'#4A3728'`)
     * [EN] Ground (lower hemisphere) bounce color (`HEX` string or `ColorRGB`, default: `'#4A3728'`)
     * @param lux -
     * [KO] 반구 환경광의 조도 (Lux 단위, 기본값: `50`)
     * [EN] Illuminance of the hemisphere light (in Lux, default: `50`)
     * @param direction -
     * [KO] 하늘(위쪽) 극점 방향 벡터 (`[x, y, z]`, 기본값: `[0, 1, 0]`)
     * [EN] Sky pole direction vector (`[x, y, z]`, default: `[0, 1, 0]`)
     */
    constructor(
        skyColor: string | ColorRGB = '#87CEEB',
        groundColor: string | ColorRGB = '#4A3728',
        lux: number = 50,
        direction: [number, number, number] = [0, 1, 0]
    ) {
        super(resolveColorRGB(skyColor));
        this.#groundColor = resolveColorRGB(groundColor);
        validatePositiveNumberRange(lux, 0);
        this.#lux = lux;
        this.direction = direction;
    }

    /**
     * [KO] 하늘(위쪽) 색상(`ColorRGB`) 인스턴스를 반환하거나 설정합니다. (`this.color`와 동일한 객체)
     * [EN] Gets or sets the sky (upper hemisphere) `ColorRGB` instance (alias for `this.color`).
     */
    get skyColor(): ColorRGB {
        return this.color;
    }

    set skyColor(value: ColorRGB) {
        this.color = value;
    }

    /**
     * [KO] 지면(아래쪽) 반사 색상(`ColorRGB`) 인스턴스를 반환하거나 설정합니다.
     * [EN] Gets or sets the ground (lower hemisphere) bounce `ColorRGB` instance.
     */
    get groundColor(): ColorRGB {
        return this.#groundColor;
    }

    set groundColor(value: ColorRGB) {
        if (!(value instanceof ColorRGB)) {
            consoleAndThrowError('Only ColorRGB instances are allowed.');
        }
        this.#groundColor = value;
    }

    /**
     * [KO] 반구 환경광의 조도(Lux)를 반환하거나 설정합니다. (`0` 이상, 기본값: `50`)
     * [EN] Gets or sets the illuminance (Lux) of the hemisphere light (`>= 0`, default: `50`).
     */
    get lux(): number {
        return this.#lux;
    }

    set lux(value: number) {
        validatePositiveNumberRange(value, 0);
        this.#lux = value;
    }

    /**
     * [KO] 하늘 극점의 고도각(Elevation, 도 단위)을 반환하거나 설정합니다. 기본값은 `90°` (`[0, 1, 0]`)입니다.
     * [EN] Gets or sets the sky pole elevation angle in degrees (default: `90°` for `[0, 1, 0]`).
     */
    get elevation(): number {
        return this.#elevation;
    }

    set elevation(value: number) {
        validateNumber(value);
        this.#elevation = value;
        this.#updateDirectionFromSpherical();
    }

    /**
     * [KO] 하늘 극점의 방위각(Azimuth, 도 단위)을 반환하거나 설정합니다.
     * [EN] Gets or sets the sky pole azimuth angle in degrees.
     */
    get azimuth(): number {
        return this.#azimuth;
    }

    set azimuth(value: number) {
        validateNumber(value);
        this.#azimuth = value;
        this.#updateDirectionFromSpherical();
    }

    /**
     * [KO] 하늘 극점 방향 벡터의 X 성분을 반환하거나 설정합니다.
     * [EN] Gets or sets the X component of the sky pole direction vector.
     */
    get directionX(): number {
        return this.#directionX;
    }

    set directionX(value: number) {
        validateNumber(value);
        this.#directionX = this.#directionArray[0] = value;
        this.#updateSphericalFromDirection();
    }

    /**
     * [KO] 하늘 극점 방향 벡터의 Y 성분을 반환하거나 설정합니다.
     * [EN] Gets or sets the Y component of the sky pole direction vector.
     */
    get directionY(): number {
        return this.#directionY;
    }

    set directionY(value: number) {
        validateNumber(value);
        this.#directionY = this.#directionArray[1] = value;
        this.#updateSphericalFromDirection();
    }

    /**
     * [KO] 하늘 극점 방향 벡터의 Z 성분을 반환하거나 설정합니다.
     * [EN] Gets or sets the Z component of the sky pole direction vector.
     */
    get directionZ(): number {
        return this.#directionZ;
    }

    set directionZ(value: number) {
        validateNumber(value);
        this.#directionZ = this.#directionArray[2] = value;
        this.#updateSphericalFromDirection();
    }

    /**
     * [KO] 하늘 극점 방향 벡터(`[x, y, z]`)를 반환하거나 설정합니다. (Zero-GC 재사용 튜플 반환)
     * [EN] Gets or sets the sky pole direction vector (`[x, y, z]`, returns a reusable tuple for Zero-GC).
     */
    get direction(): [number, number, number] {
        return this.#directionArray;
    }

    set direction(value: [number, number, number]) {
        if (!Array.isArray(value) || value.length < 3) {
            consoleAndThrowError('direction must be a [number, number, number] tuple.');
        }
        validateNumber(value[0]);
        validateNumber(value[1]);
        validateNumber(value[2]);
        this.#directionX = this.#directionArray[0] = value[0];
        this.#directionY = this.#directionArray[1] = value[1];
        this.#directionZ = this.#directionArray[2] = value[2];
        this.#updateSphericalFromDirection();
    }

    #updateDirectionFromSpherical(): void {
        const el = this.#elevation * Math.PI / 180;
        const az = this.#azimuth * Math.PI / 180;
        const cosEl = Math.cos(el);
        this.#directionX = this.#directionArray[0] = cosEl * Math.cos(az);
        this.#directionY = this.#directionArray[1] = Math.sin(el);
        this.#directionZ = this.#directionArray[2] = cosEl * Math.sin(az);
    }

    #updateSphericalFromDirection(): void {
        const x = this.#directionX;
        const y = this.#directionY;
        const z = this.#directionZ;
        const len = Math.sqrt(x * x + y * y + z * z);
        if (!Number.isFinite(len) || len <= 1e-12) return;
        const nx = x / len;
        const ny = Math.max(-1, Math.min(1, y / len));
        const nz = z / len;
        this.#elevation = Math.asin(ny) * 180 / Math.PI;
        this.#azimuth = Math.atan2(nz, nx) * 180 / Math.PI;
    }
}

Object.freeze(HemisphereLight);
export default HemisphereLight;
