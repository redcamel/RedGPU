import validateUintRange from "../runtimeChecker/validateFunc/validateUintRange";
import consoleAndThrowError from "../utils/consoleAndThrowError";
import convertHexToRgb from "./convertHexToRgb";
import convertRgbToHex from "./convertRgbToHex";
import convertSrgbToLinear from "./convertSrgbToLinear";

const RGB_STRING_REGEX = /rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/;

/**
 * [KO] RGB 색상을 나타내는 클래스입니다.
 * [EN] Class representing RGB color.
 *
 * [KO] 이 클래스는 RGB 색상 값을 생성, 조작, 변환하는 메서드를 제공합니다. 색상 구성 요소의 유효성 검사 및 선택적 변경 알림을 지원합니다.
 * [EN] This class provides methods to create, manipulate, and convert RGB color values. It supports validation of color components and optional change notifications.
 * ### Example
 * ```typescript
 * // [KO] 흰색 생성
 * // [EN] Create white
 * const white = new RedGPU.Color.ColorRGB();
 *
 * // [KO] 빨간색 생성
 * // [EN] Create red
 * const red = new RedGPU.Color.ColorRGB(255, 0, 0);
 *
 * // [KO] 변경 콜백과 함께 생성
 * // [EN] Create with change callback
 * const color = new RedGPU.Color.ColorRGB(100, 150, 200, () => console.log('Color changed'));
 *
 * // [KO] 16진수로 색상 설정
 * // [EN] Set color by hex
 * color.setColorByHEX('#FF5733');
 *
 * // [KO] 정규화된 값 가져오기
 * // [EN] Get normalized values
 * const normalized = color.rgbNormal; // [1, 0.34, 0.2]
 * ```
 * @category Color
 */
class ColorRGB {
    #r: number = 255;
    #g: number = 255;
    #b: number = 255;
    #rgb: number[] = [255, 255, 255];
    #rgbNormal: number[] = [1, 1, 1];
    #rgbNormalLinear: number[] = [1, 1, 1];
    #onChange: (() => void) | undefined;

    /**
     * [KO] ColorRGB 클래스의 새 인스턴스를 생성합니다.
     * [EN] Creates a new instance of the ColorRGB class.
     * ### Example
     * ```typescript
     * const color = new RedGPU.Color.ColorRGB(255, 128, 0);
     * ```
     *
     * @param r -
     * [KO] RGB 색상의 빨간색 구성 요소. 0에서 255 사이의 값이어야 합니다.
     * [EN] Red component of the RGB color. Must be a value between 0 and 255.
     * @param g -
     * [KO] RGB 색상의 초록색 구성 요소. 0에서 255 사이의 값이어야 합니다.
     * [EN] Green component of the RGB color. Must be a value between 0 and 255.
     * @param b -
     * [KO] RGB 색상의 파란색 구성 요소. 0에서 255 사이의 값이어야 합니다.
     * [EN] Blue component of the RGB color. Must be a value between 0 and 255.
     * @param onChange -
     * [KO] 색상이 변경될 때 호출되는 선택적 콜백 함수입니다.
     * [EN] Optional callback function called when the color changes.
     * @throws
     * [KO] RGB 값이 0-255 범위를 벗어나면 오류가 발생합니다.
     * [EN] Throws an error if RGB values are out of the 0-255 range.
     */
    constructor(r: number = 255, g: number = 255, b: number = 255, onChange: (() => void) | undefined = undefined) {
        this.#validateRGB(r, g, b)
        this.#setRGB(r, g, b)
        if (onChange) this.#onChange = onChange
    }

    /**
     * [KO] 빨간색(R) 채널 값을 가져오거나 설정합니다. (0 ~ 255)
     * [EN] Gets or sets the red (R) channel value. (0 ~ 255)
     *
     * @returns
     * [KO] 0에서 255 사이의 빨간색 값
     * [EN] Red value between 0 and 255
     */
    get r(): number {
        return this.#r;
    }

    set r(value: number) {
        validateUintRange(value, 0, 255)
        this.#r = value;
        this.#onChange?.()
    }

    /**
     * [KO] 초록색(G) 채널 값을 가져오거나 설정합니다. (0 ~ 255)
     * [EN] Gets or sets the green (G) channel value. (0 ~ 255)
     *
     * @returns
     * [KO] 0에서 255 사이의 초록색 값
     * [EN] Green value between 0 and 255
     */
    get g(): number {
        return this.#g;
    }

    set g(value: number) {
        validateUintRange(value, 0, 255)
        this.#g = value;
        this.#onChange?.()
    }

    /**
     * [KO] 파란색(B) 채널 값을 가져오거나 설정합니다. (0 ~ 255)
     * [EN] Gets or sets the blue (B) channel value. (0 ~ 255)
     *
     * @returns
     * [KO] 0에서 255 사이의 파란색 값
     * [EN] Blue value between 0 and 255
     */
    get b(): number {
        return this.#b;
    }

    set b(value: number) {
        validateUintRange(value, 0, 255)
        this.#b = value;
        this.#onChange?.()
    }

    /**
     * [KO] 색상의 RGB 값을 배열로 반환합니다.
     * [EN] Returns an array containing the RGB values of the color.
     *
     * @returns
     * [KO] `[r, g, b]` 형식의 숫자 배열
     * [EN] Array of numbers in `[r, g, b]` format
     */
    get rgb(): number[] {
        const out = this.#rgb;
        out[0] = this.#r;
        out[1] = this.#g;
        out[2] = this.#b;
        return out;
    }

    /**
     * [KO] 0에서 1 사이로 정규화된 RGB 값을 배열로 반환합니다.
     * [EN] Returns normalized RGB values between 0 and 1 as an array.
     *
     * @returns
     * [KO] 정규화된 RGB 배열 `[r/255, g/255, b/255]`
     * [EN] Normalized RGB array `[r/255, g/255, b/255]`
     */
    get rgbNormal(): number[] {
        const out = this.#rgbNormal;
        out[0] = this.#r / 255;
        out[1] = this.#g / 255;
        out[2] = this.#b / 255;
        return out;
    }

    /**
     * [KO] 표준 sRGB 전달 함수(IEC 61966-2-1)로 변환된 0~1 범위의 리니어(Linear) RGB 값을 배열로 반환합니다.
     * [EN] Returns linear RGB values in the 0~1 range converted with the standard sRGB transfer function (IEC 61966-2-1) as an array.
     *
     * [KO] 핫패스 힙 할당을 막기 위해 내부 버퍼를 재사용하여 반환합니다. 값을 보관해야 하면 복사해서 사용하십시오.
     * [EN] Returns a reused internal buffer to avoid hot-path heap allocation. Copy the values if they need to be retained.
     *
     * @returns
     * [KO] 리니어 정규화 RGB 배열
     * [EN] Linear normalized RGB array
     */
    get rgbNormalLinear(): number[] {
        const out = this.#rgbNormalLinear;
        out[0] = convertSrgbToLinear(this.#r);
        out[1] = convertSrgbToLinear(this.#g);
        out[2] = convertSrgbToLinear(this.#b);
        return out;
    }

    /**
     * [KO] RGB 색상의 16진수(HEX) 문자열 표현을 반환합니다.
     * [EN] Returns the hexadecimal (HEX) string representation of the RGB color.
     *
     * @returns
     * [KO] 16진수 색상 문자열 (예: `"#FF8000"`)
     * [EN] Hexadecimal color string (e.g., `"#FF8000"`)
     */
    get hex(): string {
        return convertRgbToHex(this.#r, this.#g, this.#b);
    }

    /**
     * [KO] 제공된 RGB 값을 기반으로 객체의 색상을 설정합니다.
     * [EN] Sets the color of the object based on the provided RGB values.
     * ### Example
     * ```typescript
     * const color = new RedGPU.Color.ColorRGB();
     * color.setColorByRGB(255, 128, 0);
     * ```
     * @param r -
     * [KO] 0-255 범위의 빨간색 값
     * [EN] Red value in the range of 0-255
     * @param g -
     * [KO] 0-255 범위의 초록색 값
     * [EN] Green value in the range of 0-255
     * @param b -
     * [KO] 0-255 범위의 파란색 값
     * [EN] Blue value in the range of 0-255
     * @throws
     * [KO] RGB 값이 0-255 범위를 벗어나면 오류가 발생합니다.
     * [EN] Throws an error if RGB values are out of the 0-255 range.
     */
    setColorByRGB(r: number, g: number, b: number) {
        this.#validateRGB(r, g, b)
        this.#setRGB(r, g, b)
    }

    /**
     * [KO] 16진수 색상 코드를 사용하여 객체의 색상을 설정합니다.
     * [EN] Sets the color of the object using a hexadecimal color code.
     * ### Example
     * ```typescript
     * const color = new RedGPU.Color.ColorRGB();
     * color.setColorByHEX('#FF8000');
     * color.setColorByHEX(0xFF8000);
     * ```
     * @param hexColor -
     * [KO] 색상을 설정할 16진수 색상 코드 (문자열 또는 숫자)
     * [EN] Hexadecimal color code to set the color (string or number)
     * @throws
     * [KO] 유효하지 않은 16진수 색상 코드인 경우 오류가 발생합니다.
     * [EN] Throws an error if the hexadecimal color code is invalid.
     */
    setColorByHEX(hexColor: string | number) {
        const {r, g, b} = convertHexToRgb(hexColor)
        this.#setRGB(r, g, b)
    }

    /**
     * [KO] RGB 색상 값을 나타내는 문자열을 파싱하여 객체의 색상을 설정합니다.
     * [EN] Parses a string representing an RGB color value and sets the object's color.
     * ### Example
     * ```typescript
     * const color = new RedGPU.Color.ColorRGB();
     * color.setColorByRGBString('rgb(255, 128, 0)');
     * color.setColorByRGBString('rgb( 255 , 128 , 0 )');
     * ```
     * @param rgbString -
     * [KO] "rgb(r, g, b)" 형식의 RGB 색상 값을 나타내는 문자열
     * [EN] String representing RGB color values in "rgb(r, g, b)" format
     * @throws
     * [KO] 주어진 rgbString이 유효한 RGB 색상 값이 아닌 경우 오류가 발생합니다.
     * [EN] Throws an error if the provided rgbString is not a valid RGB color value.
     */
    setColorByRGBString(rgbString: string) {
        const rgbMatch = RGB_STRING_REGEX.exec(rgbString);
        if (!rgbMatch) consoleAndThrowError(`유효하지 않은 rgb 색상 값입니다: ${rgbString}`);
        const r = +rgbMatch[1];
        const g = +rgbMatch[2];
        const b = +rgbMatch[3];
        this.#validateRGB(r, g, b)
        this.#setRGB(r, g, b)
    }

    #setRGB(r: number, g: number, b: number) {
        this.#r = r
        this.#g = g
        this.#b = b
        this.#onChange?.()
    }

    #validateRGB(r: number, g: number, b: number) {
        validateUintRange(r, 0, 255)
        validateUintRange(g, 0, 255)
        validateUintRange(b, 0, 255)
    }
}

Object.freeze(ColorRGB)
export default ColorRGB
