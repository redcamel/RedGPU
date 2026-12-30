import type Scene from "../display/scene/Scene";
import SoundPlaybackCore, {SoundPlaybackOptions} from "./core/SoundPlaybackCore";
import SoundListener from "./SoundListener";

/**
 * [KO] `Sound2D` 생성자 옵션 인터페이스입니다.
 * [EN] Constructor options interface for `Sound2D`.
 * @category Sound
 */
export type Sound2DOptions = SoundPlaybackOptions;

/**
 * [KO] 카메라 위치와 무관하게 일정한 볼륨·스테레오로 재생되는 2D 전역 사운드 클래스입니다. (BGM, UI 효과음 등)
 * [EN] 2D global sound class played at uniform stereo volume independent of camera position (BGM, UI SFX, etc.).
 *
 * ### Example
 * ```typescript
 * const bgm = new RedGPU.Sound.Sound2D(scene, { url: '/assets/bgm.mp3', loop: true, autoPlay: true });
 * ```
 *
 * @see [Forest Sound Example](/RedGPU/examples/3d/sound/forestSound/)
 * @see [Spatial Sound Example](/RedGPU/examples/3d/sound/spatialSound/)
 * @category Sound
 */
class Sound2D {
    #playback: SoundPlaybackCore;

    /**
     * [KO] `Sound2D` 인스턴스를 생성합니다.
     * [EN] Creates a `Sound2D` instance.
     *
     * @param target -
     * [KO] `Scene` 또는 `SoundListener` (`Scene` 전달 시 `scene.soundListener`를 자동 지연 생성·공유)
     * [EN] `Scene` or `SoundListener` (lazily creates and shares `scene.soundListener` when a `Scene` is passed)
     * @param options -
     * [KO] 초기 사운드 옵션 (`url`, `buffer`, `volume`, `loop`, `playbackRate`, `autoPlay`, `onEnded`)
     * [EN] Optional initial sound configuration
     */
    constructor(target: Scene | SoundListener, options?: Sound2DOptions) {
        const listener = target instanceof SoundListener ? target : target.soundListener;
        this.#playback = new SoundPlaybackCore(listener, listener.masterGain);
        this.#playback.applyOptions(options);
    }

    /**
     * [KO] 연결된 `SoundListener`를 반환합니다.
     * [EN] Returns the associated `SoundListener`.
     */
    get listener(): SoundListener {
        return this.#playback.listener;
    }

    /**
     * [KO] 내부 개별 볼륨 `GainNode`를 반환합니다.
     * [EN] Returns the internal `GainNode`.
     */
    get gainNode(): GainNode {
        return this.#playback.gainNode;
    }

    /**
     * [KO] 현재 설정된 `AudioBuffer`를 반환합니다.
     * [EN] Returns the currently assigned `AudioBuffer`.
     */
    get buffer(): AudioBuffer | null {
        return this.#playback.buffer;
    }

    /**
     * [KO] 개별 볼륨을 가져오거나 설정합니다. (`0` 이상, 기본값: `1.0`)
     * [EN] Gets or sets the individual volume (`>= 0`, default: `1.0`).
     */
    get volume(): number {
        return this.#playback.volume;
    }

    set volume(value: number) {
        this.#playback.volume = value;
    }

    /**
     * [KO] 반복 재생 여부를 가져오거나 설정합니다. (기본값: `false`)
     * [EN] Gets or sets whether playback loops (default: `false`).
     */
    get loop(): boolean {
        return this.#playback.loop;
    }

    set loop(value: boolean) {
        this.#playback.loop = value;
    }

    /**
     * [KO] 재생 배속을 가져오거나 설정합니다. (`0` 초과, 기본값: `1.0`)
     * [EN] Gets or sets the playback rate (`> 0`, default: `1.0`).
     */
    get playbackRate(): number {
        return this.#playback.playbackRate;
    }

    set playbackRate(value: number) {
        this.#playback.playbackRate = value;
    }

    /**
     * [KO] 현재 재생 중인지 여부를 반환합니다.
     * [EN] Returns whether this sound is currently playing.
     */
    get isPlaying(): boolean {
        return this.#playback.isPlaying;
    }

    /**
     * [KO] `Sound2D`가 파기되었는지 여부를 반환합니다.
     * [EN] Returns whether this `Sound2D` instance has been destroyed.
     */
    get destroyed(): boolean {
        return this.#playback.destroyed;
    }

    /**
     * [KO] 자연 재생 완료 시 호출될 콜백을 가져오거나 설정합니다.
     * [EN] Gets or sets the callback invoked when playback finishes naturally.
     */
    get onEnded(): (() => void) | null {
        return this.#playback.onEnded;
    }

    set onEnded(callback: (() => void) | null) {
        this.#playback.onEnded = callback;
    }

    /**
     * [KO] 디코딩된 `AudioBuffer`를 직접 설정합니다.
     * [EN] Assigns a decoded `AudioBuffer` directly.
     *
     * @param buffer -
     * [KO] 설정할 `AudioBuffer` 또는 `null`
     * [EN] `AudioBuffer` to assign or `null`
     * @returns
     * [KO] 메서드 체이닝을 위한 현재 `Sound2D` 인스턴스
     * [EN] Current `Sound2D` instance for method chaining
     */
    setBuffer(buffer: AudioBuffer | null): this {
        this.#playback.setBuffer(buffer);
        return this;
    }

    /**
     * [KO] URL에서 오디오를 비동기 로드·디코딩해 버퍼로 설정합니다. (`AbortSignal` 취소 지원)
     * [EN] Asynchronously fetches and decodes audio from a URL (`AbortSignal` supported).
     *
     * @param url -
     * [KO] 로드할 오디오 파일 URL
     * [EN] URL of the audio file to load
     * @param signal -
     * [KO] 요청 취소용 `AbortSignal` (선택)
     * [EN] Optional `AbortSignal` to cancel the request
     * @returns
     * [KO] 로드가 완료된 현재 `Sound2D` 인스턴스 Promise
     * [EN] Promise resolving to the current `Sound2D` instance
     */
    async load(url: string, signal?: AbortSignal): Promise<this> {
        await this.#playback.load(url, signal);
        return this;
    }

    /**
     * [KO] 사운드를 재생(또는 일시정지 위치에서 재개)합니다.
     * [EN] Starts (or resumes) audio playback.
     *
     * @param delay -
     * [KO] 재생 시작 전 지연 시간(초, 기본값: `0`)
     * [EN] Delay before playback starts in seconds (default: `0`)
     * @returns
     * [KO] 메서드 체이닝을 위한 현재 `Sound2D` 인스턴스
     * [EN] Current `Sound2D` instance for method chaining
     */
    play(delay: number = 0): this {
        this.#playback.play(delay);
        return this;
    }

    /**
     * [KO] 현재 재생 위치를 저장하고 일시 정지합니다.
     * [EN] Pauses playback while preserving the current playback offset.
     *
     * @returns
     * [KO] 메서드 체이닝을 위한 현재 `Sound2D` 인스턴스
     * [EN] Current `Sound2D` instance for method chaining
     */
    pause(): this {
        this.#playback.pause();
        return this;
    }

    /**
     * [KO] 재생을 중단하고 오프셋을 `0`으로 초기화합니다.
     * [EN] Stops playback and resets the playback offset to `0`.
     *
     * @returns
     * [KO] 메서드 체이닝을 위한 현재 `Sound2D` 인스턴스
     * [EN] Current `Sound2D` instance for method chaining
     */
    stop(): this {
        this.#playback.stop();
        return this;
    }

    /**
     * [KO] 진행 중인 로딩과 오디오 노드를 모두 정리합니다.
     * [EN] Cancels any pending load and disconnects all internal audio nodes.
     */
    destroy(): void {
        this.#playback.destroy();
    }
}

Object.freeze(Sound2D);
export default Sound2D;
