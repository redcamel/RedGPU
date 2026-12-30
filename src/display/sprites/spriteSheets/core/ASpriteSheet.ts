import RedGPUContext from "../../../../context/RedGPUContext";
import Geometry from "../../../../geometry/Geometry";
import GPU_ADDRESS_MODE from "../../../../gpuConst/GPU_ADDRESS_MODE";
import BitmapMaterial from "../../../../material/bitmapMaterial/BitmapMaterial";
import Primitive from "../../../../primitive/core/Primitive";
import BitmapTexture from "../../../../resources/texture/BitmapTexture";
import Sampler from "../../../../resources/sampler/Sampler";
import consoleAndThrowError from "../../../../utils/consoleAndThrowError";
import Mesh from "../../../mesh/Mesh";
import RenderViewStateData from "../../../view/core/RenderViewStateData";
import SpriteSheetInfo from "../SpriteSheetInfo";
import definePositiveNumber from "../../../../defineProperty/funcs/number/definePositiveNumber";
import validateUintRange from "../../../../runtimeChecker/validateFunc/validateUintRange";

/**
 * [KO] 스프라이트 시트의 격자 분할 및 프레임 인덱싱 속성을 정의하는 인터페이스입니다.
 * [EN] Interface defining grid division and frame indexing properties of a sprite sheet.
 *
 * @category Core
 */
interface ASpriteSheet {
    /**
     * [KO] 가로 세그먼트 분할 수
     * [EN] Number of horizontal segments
     */
    segmentW: number;
    /**
     * [KO] 세로 세그먼트 분할 수
     * [EN] Number of vertical segments
     */
    segmentH: number;
    /**
     * [KO] 현재 프레임 인덱스
     * [EN] Current frame index
     */
    currentIndex: number;
}

/**
 * [KO] 2D 및 3D 스프라이트 시트 애니메이션의 공통 동작을 정의하는 추상 클래스입니다.
 * [EN] Abstract class that defines common behavior for 2D and 3D sprite sheet animations.
 *
 * ::: warning
 * [KO] 이 클래스는 추상 클래스이므로 직접 인스턴스를 생성할 수 없습니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is an abstract class, so you cannot create an instance directly.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @see [SpriteSheet2D Basic Example](/RedGPU/examples/2d/spriteSheet2D/basic/)
 * @see [SpriteSheet3D Basic Example](/RedGPU/examples/3d/sprite/spriteSheet3D/)
 * @see [SpriteSheet3D Compare Example](/RedGPU/examples/3d/sprite/spriteSheet3DCompare/)
 * @see [SpriteSheet2D MouseEvent Example](/RedGPU/examples/2d/interaction/mouseEvent/spriteSheet2D/)
 * @see [SpriteSheet3D MouseEvent Example](/RedGPU/examples/3d/interaction/mouseEvent/spriteSheet3D/)
 * @category Core
 */
class ASpriteSheet extends Mesh<BitmapMaterial> {
    #frameRate: number = 0
    #nextFrameTime: number = 0
    #perFrameTime: number = 0
    #playYn: boolean = true
    #loop: boolean = true
    #startIndex: number = 0
    #endIndex: number = 0
    #spriteSheetInfo: SpriteSheetInfo
    #setRenderSize: (texture: BitmapTexture, segmentW: number, segmentH: number) => void
    #state: string = 'play'

    /**
     * [KO] ASpriteSheet 인스턴스를 초기화합니다.
     * [EN] Initializes an ASpriteSheet instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param spriteSheetInfo -
     * [KO] 스프라이트 시트 정보 객체
     * [EN] Sprite sheet information object
     * @param setRenderSize -
     * [KO] 세그먼트 크기 갱신 콜백 함수
     * [EN] Callback function to update segment render size
     * @param geometry -
     * [KO] 사용할 지오메트리 또는 프리미티브 인스턴스 (선택)
     * [EN] Geometry or primitive instance to use (optional)
     */
    constructor(redGPUContext: RedGPUContext, spriteSheetInfo: SpriteSheetInfo, setRenderSize: (texture: BitmapTexture, segmentW: number, segmentH: number) => void, geometry?: Geometry | Primitive | null) {
        super(redGPUContext, geometry, new BitmapMaterial(redGPUContext));
        this.#setRenderSize = setRenderSize
        if (this.material) {
            this.material.transparent = true
        }
        this.dirtyPipeline = true
        this.dirtyTransform = true
        this.#spriteSheetInfo = spriteSheetInfo;
        this.spriteSheetInfo = spriteSheetInfo;
        if (this.material) {
            this.material.diffuseTextureSampler = new Sampler(redGPUContext)
            this.material.diffuseTextureSampler.addressModeU = GPU_ADDRESS_MODE.REPEAT
            this.material.diffuseTextureSampler.addressModeV = GPU_ADDRESS_MODE.REPEAT
        }
    }

    /**
     * [KO] 현재 애니메이션 재생 상태를 반환합니다.
     * [EN] Returns the current animation playback state.
     *
     * @returns
     * [KO] 재생 상태 문자열 (`'play'`, `'pause'`, `'stop'`)
     * [EN] Playback state string (`'play'`, `'pause'`, `'stop'`)
     */
    get state(): string {
        return this.#state;
    }

    /**
     * [KO] 애니메이션 반복 재생 여부를 반환하거나 설정합니다.
     * [EN] Returns or sets whether the animation loops.
     *
     * @returns
     * [KO] 반복 재생 여부
     * [EN] Whether playback loops
     */
    get loop(): boolean {
        return this.#loop;
    }

    set loop(value: boolean) {
        this.#loop = value;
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
        return this.segmentW * this.segmentH;
    }

    /**
     * [KO] 애니메이션 재생 시작 프레임 인덱스(inclusive)를 반환하거나 설정합니다. (`0 ~ totalFrame - 1` 범위로 클램프)
     * [EN] Gets or sets the starting frame index (inclusive) of the animation clip. (Clamped to `0 ~ totalFrame - 1`)
     *
     * @returns
     * [KO] 시작 프레임 인덱스
     * [EN] Starting frame index
     */
    get startIndex(): number {
        return this.#startIndex;
    }

    set startIndex(value: number) {
        validateUintRange(value);
        const maxIndex = Math.max(0, this.totalFrame - 1);
        this.#startIndex = Math.min(value, maxIndex);
    }

    /**
     * [KO] 애니메이션 재생 종료 프레임 인덱스(inclusive)를 반환하거나 설정합니다. (`0 ~ totalFrame - 1` 범위로 클램프)
     * [EN] Gets or sets the ending frame index (inclusive) of the animation clip. (Clamped to `0 ~ totalFrame - 1`)
     *
     * @returns
     * [KO] 종료 프레임 인덱스
     * [EN] Ending frame index
     */
    get endIndex(): number {
        return this.#endIndex;
    }

    set endIndex(value: number) {
        validateUintRange(value);
        const maxIndex = Math.max(0, this.totalFrame - 1);
        this.#endIndex = Math.min(value, maxIndex);
    }

    /**
     * [KO] 초당 프레임 수(FPS)를 반환하거나 설정합니다. 음수 입력 시 `0`으로 보정됩니다.
     * [EN] Returns or sets the frame rate (FPS). Negative values are clamped to `0`.
     *
     * @returns
     * [KO] 초당 프레임 수 (FPS)
     * [EN] Frames per second (FPS)
     */
    get frameRate() {
        return this.#frameRate;
    }

    set frameRate(value) {
        if (value < 0) value = 0;
        if (this.#frameRate === 0 && value) {
            this.#nextFrameTime = 0;
        }
        this.#frameRate = value;
        this.#perFrameTime = 1000 / this.#frameRate;
    }

    /**
     * [KO] 현재 지오메트리를 반환합니다. 지오메트리 변경 시도는 에러를 발생시킵니다.
     * [EN] Returns the current geometry. Attempting to change the geometry throws an error.
     *
     * @returns
     * [KO] 지오메트리 인스턴스
     * [EN] Geometry instance
     */
    get geometry(): Geometry | Primitive | null {
        return super.geometry;
    }

    set geometry(value: Geometry | Primitive | null) {
        consoleAndThrowError('ASpriteSheet can not change geometry')
    }

    /**
     * [KO] 현재 머티리얼을 반환합니다. 머티리얼 변경 시도는 에러를 발생시킵니다.
     * [EN] Returns the current material. Attempting to change the material throws an error.
     *
     * @returns
     * [KO] 머티리얼 인스턴스
     * [EN] Material instance
     */
    get material() {
        return super.material
    }

    set material(value) {
        consoleAndThrowError('ASpriteSheet can not change material')
    }

    /**
     * [KO] 적용된 스프라이트 시트 정보를 반환하거나 설정합니다.
     * [EN] Returns or sets the applied sprite sheet information.
     *
     * @returns
     * [KO] SpriteSheetInfo 인스턴스
     * [EN] SpriteSheetInfo instance
     */
    get spriteSheetInfo(): SpriteSheetInfo {
        return this.#spriteSheetInfo;
    }

    set spriteSheetInfo(value: SpriteSheetInfo) {
        this.#spriteSheetInfo = value;
        this.frameRate = value.frameRate;
        this.segmentW = value.segmentW;
        this.segmentH = value.segmentH;
        this.startIndex = value.startIndex;
        this.endIndex = value.endIndex;
        this.currentIndex = this.#startIndex;
        this.#loop = value.loop;
        this.#nextFrameTime = 0;
        if (this.material) {
            this.material.diffuseTexture = value.texture;
        }
    }

    /**
     * [KO] 애니메이션 재생을 시작하고 상태를 `'play'`로 변경합니다. 선택 인자로 구간(`from ~ to`), 반복 여부(`loop`), 프레임 레이트(`frameRate`)를 즉시 지정할 수 있으며 `from > to` 시 역방향 재생합니다.
     * [EN] Starts animation playback and changes the state to `'play'`. Optional arguments allow setting the clip range (`from ~ to`), loop mode (`loop`), and frame rate (`frameRate`); when `from > to`, plays in reverse.
     *
     * @param from -
     * [KO] 시작 프레임 인덱스(inclusive, 선택)
     * [EN] Starting frame index (inclusive, optional)
     * @param to -
     * [KO] 종료 프레임 인덱스(inclusive, 선택)
     * [EN] Ending frame index (inclusive, optional)
     * @param loop -
     * [KO] 반복 재생 여부 (선택)
     * [EN] Whether to loop playback (optional)
     * @param frameRate -
     * [KO] 초당 프레임 수 (선택)
     * [EN] Frames per second (optional)
     */
    play(from?: number, to?: number, loop?: boolean, frameRate?: number) {
        if (from !== undefined) {
            this.startIndex = from;
            this.currentIndex = this.#startIndex;
        }
        if (to !== undefined) {
            this.endIndex = to;
        }
        if (loop !== undefined) {
            this.loop = loop;
        }
        if (frameRate !== undefined) {
            this.frameRate = frameRate;
        }
        const maxIndex = Math.max(0, this.totalFrame - 1);
        const start = Math.min(this.#startIndex, maxIndex);
        const end = Math.min(this.#endIndex, maxIndex);
        if (from === undefined && !this.#loop && this.currentIndex === end) {
            this.currentIndex = start;
        }
        this.#playYn = true;
        this.#state = 'play';
        this.#nextFrameTime = 0;
    };

    /**
     * [KO] 현재 프레임에서 애니메이션을 일시정지하고 상태를 `'pause'`로 변경합니다.
     * [EN] Pauses the animation at the current frame and changes the state to `'pause'`.
     */
    pause() {
        this.#playYn = false;
        this.#state = 'pause';
    };

    /**
     * [KO] 애니메이션을 정지하고 현재 클립의 시작 프레임(`startIndex`)으로 초기화한 뒤 상태를 `'stop'`으로 변경합니다.
     * [EN] Stops the animation, resets to the current clip's starting frame (`startIndex`), and changes the state to `'stop'`.
     */
    stop() {
        this.#playYn = false;
        const maxIndex = Math.max(0, this.totalFrame - 1);
        this.currentIndex = Math.min(this.#startIndex, maxIndex);
        this.#state = 'stop';
    };

    /**
     * [KO] 다른 스프라이트 시트 인스턴스의 재생 설정·상태 및 하위 계층을 현재 인스턴스로 복사합니다.
     * [EN] Copies playback settings, state, and optionally child hierarchy from another sprite sheet instance.
     *
     * @param source -
     * [KO] 복사 원본 인스턴스
     * [EN] Source instance to copy from
     * @param recursive -
     * [KO] 하위 자식 객체까지 재귀 복제할지 여부 (기본값: `true`)
     * [EN] Whether to recursively clone child objects (default: `true`)
     * @returns
     * [KO] 현재 인스턴스
     * [EN] This instance
     */
    override copy(source: this, recursive: boolean = true): this {
        if (source === this) return this;
        super.copy(source, recursive);
        this.loop = source.loop;
        this.frameRate = source.frameRate;
        this.segmentW = source.segmentW;
        this.segmentH = source.segmentH;
        this.startIndex = source.startIndex;
        this.endIndex = source.endIndex;
        this.currentIndex = source.currentIndex;
        if (source.state === 'pause') {
            this.pause();
        } else if (source.state === 'stop') {
            this.stop();
        } else {
            this.#playYn = true;
            this.#state = 'play';
            this.#nextFrameTime = 0;
        }
        return this;
    }

    /**
     * [KO] 경과 시간에 따라 현재 프레임 인덱스를 갱신하고 스프라이트 시트를 렌더링합니다.
     * [EN] Updates the current frame index based on elapsed time and renders the sprite sheet.
     *
     * @param renderViewStateData -
     * [KO] 뷰 렌더링 상태 데이터
     * [EN] View rendering state data
     */
    render(renderViewStateData: RenderViewStateData) {
        if (this.material) {
            const {diffuseTexture} = this.material;
            if (diffuseTexture instanceof BitmapTexture) {
                this.#setRenderSize(diffuseTexture, this.segmentW, this.segmentH)
            }
        }
        const {timestamp} = renderViewStateData;
        if (!this.#nextFrameTime) this.#nextFrameTime = this.#perFrameTime + timestamp;
        if (this.#playYn && this.#nextFrameTime < timestamp && this.#frameRate) {
            const rawGapFrame = Math.floor((timestamp - this.#nextFrameTime) / this.#perFrameTime);
            const gapFrame = (Number.isFinite(rawGapFrame) ? rawGapFrame : 0) || 1;
            this.#nextFrameTime = this.#perFrameTime + timestamp;

            const maxIndex = Math.max(0, this.totalFrame - 1);
            const start = Math.min(this.#startIndex, maxIndex);
            const end = Math.min(this.#endIndex, maxIndex);

            if (start === end) {
                this.currentIndex = start;
                if (!this.#loop) {
                    this.#playYn = false;
                    this.#state = 'pause';
                }
            } else {
                const minIdx = start < end ? start : end;
                const maxIdx = start < end ? end : start;
                const cur = this.currentIndex;
                const base = (cur < minIdx || cur > maxIdx) ? start : cur;

                if (start < end) {
                    const next = base + gapFrame;
                    if (next > end) {
                        if (this.#loop) {
                            const range = end - start + 1;
                            this.currentIndex = start + ((next - start) % range);
                        } else {
                            this.#playYn = false;
                            this.currentIndex = end;
                            this.#state = 'pause';
                        }
                    } else {
                        this.currentIndex = next;
                    }
                } else {
                    const next = base - gapFrame;
                    if (next < end) {
                        if (this.#loop) {
                            const range = start - end + 1;
                            this.currentIndex = start - ((start - next) % range);
                        } else {
                            this.#playYn = false;
                            this.currentIndex = end;
                            this.#state = 'pause';
                        }
                    } else {
                        this.currentIndex = next;
                    }
                }
            }
        }
        super.render(renderViewStateData);
    }
}

definePositiveNumber(ASpriteSheet, [
    {key: 'segmentW', value: 5, min: 1},
    {key: 'segmentH', value: 3, min: 1},
    {key: 'currentIndex', value: 0}
])
Object.freeze(ASpriteSheet)
export default ASpriteSheet
