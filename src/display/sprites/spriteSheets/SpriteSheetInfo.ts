import RedGPUObject from "../../../base/RedGPUObject";
import RedGPUContext from "../../../context/RedGPUContext";
import BitmapTexture from "../../../resources/texture/BitmapTexture";
import validateUintRange from "../../../runtimeChecker/validateFunc/validateUintRange";
import consoleAndThrowError from "../../../utils/consoleAndThrowError";

/**
 * [KO] `SpriteSheetInfo` 생성 시 재생 구간 및 속도를 지정하는 옵션 인터페이스입니다.
 * [EN] Options interface specifying playback clip range and speed when creating a `SpriteSheetInfo`.
 *
 * @category SpriteSheet
 */
export interface SpriteSheetInfoOptions {
    /**
     * [KO] 시작 프레임 인덱스 (inclusive, 기본값: `0`, `0 ~ segmentW * segmentH - 1` 범위로 클램프)
     * [EN] Starting frame index (inclusive, default: `0`, clamped to `0 ~ segmentW * segmentH - 1`)
     */
    startIndex?: number;
    /**
     * [KO] 종료 프레임 인덱스 (inclusive, 기본값: `segmentW * segmentH - 1`, `0 ~ segmentW * segmentH - 1` 범위로 클램프)
     * [EN] Ending frame index (inclusive, default: `segmentW * segmentH - 1`, clamped to `0 ~ segmentW * segmentH - 1`)
     */
    endIndex?: number;
    /**
     * [KO] 반복 재생 여부 (기본값: `true`)
     * [EN] Whether to loop playback (default: `true`)
     */
    loop?: boolean;
    /**
     * [KO] 초당 재생 프레임 수 (기본값: `60`)
     * [EN] Frames per second (default: `60`)
     */
    frameRate?: number;
}

/**
 * [KO] 스프라이트 시트 애니메이션의 격자 분할 정보와 재생 클립 설정을 정의하는 데이터 클래스입니다.
 * [EN] Data class that defines grid division information and playback clip settings for sprite sheet animations.
 *
 * ### Example
 * ```typescript
 * const info = new RedGPU.Display.SpriteSheetInfo(
 *     redGPUContext,
 *     'path/to/image.png',
 *     5, 3,
 *     { startIndex: 0, endIndex: 14, loop: true, frameRate: 24 }
 * );
 * ```
 *
 * @see [SpriteSheet2D Basic Example](/RedGPU/examples/2d/spriteSheet2D/basic/)
 * @see [SpriteSheet3D Basic Example](/RedGPU/examples/3d/sprite/spriteSheet3D/)
 * @category SpriteSheet
 */
class SpriteSheetInfo extends RedGPUObject {
    #segmentW: number = 1
    #segmentH: number = 1
    #startIndex: number = 0
    #endIndex: number = 0
    #frameRate: number = 60
    #loop: boolean = true
    #texture: BitmapTexture

    /**
     * [KO] SpriteSheetInfo 인스턴스를 생성합니다.
     * [EN] Creates a SpriteSheetInfo instance.
     *
     * ### Example
     * ```typescript
     * const info = new RedGPU.Display.SpriteSheetInfo(redGPUContext, 'sheet.png', 5, 3, { frameRate: 24 });
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param src -
     * [KO] 스프라이트 시트 이미지 경로 또는 URL
     * [EN] Sprite sheet image path or URL
     * @param segmentW -
     * [KO] 가로 세그먼트 분할 수 (1 이상의 정수)
     * [EN] Number of horizontal segments (integer >= 1)
     * @param segmentH -
     * [KO] 세로 세그먼트 분할 수 (1 이상의 정수)
     * [EN] Number of vertical segments (integer >= 1)
     * @param options -
     * [KO] 재생 클립 및 속도 옵션 (`startIndex`, `endIndex`, `loop`, `frameRate`)
     * [EN] Playback clip and speed options (`startIndex`, `endIndex`, `loop`, `frameRate`)
     * @throws
     * [KO] 숫자 매개변수가 유효한 부호 없는 정수 범위를 벗어날 경우 에러 발생
     * [EN] Throws an error if numeric parameters are out of valid unsigned integer range
     */
    constructor(
        redGPUContext: RedGPUContext,
        src: string,
        segmentW: number,
        segmentH: number,
        options?: SpriteSheetInfoOptions
    ) {
        super(redGPUContext)
        validateUintRange(segmentW, 1)
        validateUintRange(segmentH, 1)
        if (options !== undefined && (typeof options !== 'object' || options === null || Array.isArray(options))) {
            consoleAndThrowError('SpriteSheetInfo options must be an object ({ startIndex?, endIndex?, loop?, frameRate? }).')
        }
        const maxIndex = segmentW * segmentH - 1
        const {
            startIndex = 0,
            endIndex = maxIndex,
            loop = true,
            frameRate = 60,
        } = options || {}
        validateUintRange(startIndex)
        validateUintRange(endIndex)
        validateUintRange(frameRate)
        this.#segmentW = segmentW
        this.#segmentH = segmentH
        this.#startIndex = Math.min(startIndex, maxIndex)
        this.#endIndex = Math.min(endIndex, maxIndex)
        this.#texture = new BitmapTexture(redGPUContext, src)
        this.#loop = Boolean(loop)
        this.#frameRate = frameRate
    }

    /**
     * [KO] 가로 세그먼트 분할 수를 반환합니다.
     * [EN] Returns the number of horizontal segments.
     *
     * @returns
     * [KO] 가로 세그먼트 수
     * [EN] Number of horizontal segments
     */
    get segmentW(): number {
        return this.#segmentW;
    }

    /**
     * [KO] 세로 세그먼트 분할 수를 반환합니다.
     * [EN] Returns the number of vertical segments.
     *
     * @returns
     * [KO] 세로 세그먼트 수
     * [EN] Number of vertical segments
     */
    get segmentH(): number {
        return this.#segmentH;
    }

    /**
     * [KO] 시트 격자의 총 프레임 슬롯 수(`segmentW * segmentH`)를 반환합니다.
     * [EN] Returns the total frame slot count of the sheet grid (`segmentW * segmentH`).
     *
     * @returns
     * [KO] 총 프레임 슬롯 수
     * [EN] Total frame slot count
     */
    get totalFrame(): number {
        return this.#segmentW * this.#segmentH;
    }

    /**
     * [KO] 시작 프레임 인덱스를 반환합니다.
     * [EN] Returns the starting frame index.
     *
     * @returns
     * [KO] 시작 프레임 인덱스 (0부터 시작)
     * [EN] Starting frame index (0-based)
     */
    get startIndex(): number {
        return this.#startIndex;
    }

    /**
     * [KO] 종료 프레임 인덱스(inclusive)를 반환합니다.
     * [EN] Returns the ending frame index (inclusive).
     *
     * @returns
     * [KO] 종료 프레임 인덱스 (`0 ~ totalFrame - 1`)
     * [EN] Ending frame index (`0 ~ totalFrame - 1`)
     */
    get endIndex(): number {
        return this.#endIndex;
    }

    /**
     * [KO] 스프라이트 시트의 비트맵 텍스처를 반환합니다.
     * [EN] Returns the bitmap texture of the sprite sheet.
     *
     * @returns
     * [KO] 비트맵 텍스처 인스턴스
     * [EN] BitmapTexture instance
     */
    get texture(): BitmapTexture {
        return this.#texture;
    }

    /**
     * [KO] 초당 애니메이션 프레임 수(FPS)를 반환합니다.
     * [EN] Returns the animation frame rate (FPS).
     *
     * @returns
     * [KO] 초당 프레임 수
     * [EN] Frames per second
     */
    get frameRate(): number {
        return this.#frameRate;
    }

    /**
     * [KO] 반복 재생 여부를 반환합니다.
     * [EN] Returns whether playback loops.
     *
     * @returns
     * [KO] 반복 재생 여부
     * [EN] Whether playback loops
     */
    get loop(): boolean {
        return this.#loop;
    }
}

Object.freeze(SpriteSheetInfo)
export default SpriteSheetInfo
