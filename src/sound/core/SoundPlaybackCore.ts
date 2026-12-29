import validateNumber from "../../runtimeChecker/validateFunc/validateNumber";
import validatePositiveNumberRange from "../../runtimeChecker/validateFunc/validatePositiveNumberRange";
import {linkAbortSignal} from "../../utils/abort/abortUtils";
import SoundListener from "../SoundListener";
import SoundLoader from "../SoundLoader";

/**
 * [KO] `Sound2D`와 `Sound3D`가 공통으로 지원하는 생성자 옵션 인터페이스입니다.
 * [EN] Common constructor options shared by `Sound2D` and `Sound3D`.
 * @category Sound
 */
export interface SoundPlaybackOptions {
    /**
     * [KO] 비동기 로드할 오디오 파일 URL (`buffer`가 함께 주어지면 `buffer` 우선)
     * [EN] Optional audio URL to load asynchronously (`buffer` takes precedence if both are provided)
     */
    url?: string;
    /**
     * [KO] 사전 디코딩된 `AudioBuffer`
     * [EN] Pre-decoded `AudioBuffer`
     */
    buffer?: AudioBuffer;
    /**
     * [KO] 초기 개별 볼륨 (`0` 이상, 기본값: `1.0`)
     * [EN] Initial individual volume (`>= 0`, default: `1.0`)
     */
    volume?: number;
    /**
     * [KO] 반복 재생 여부 (기본값: `false`)
     * [EN] Whether playback loops (default: `false`)
     */
    loop?: boolean;
    /**
     * [KO] 재생 배속 (`0` 초과, 기본값: `1.0`)
     * [EN] Playback rate (`> 0`, default: `1.0`)
     */
    playbackRate?: number;
    /**
     * [KO] 버퍼 준비 완료 시 즉시 자동 재생할지 여부 (기본값: `false`)
     * [EN] Whether to automatically start playback once the buffer is ready (default: `false`)
     */
    autoPlay?: boolean;
    /**
     * [KO] 자연 재생 완료 시 호출될 콜백
     * [EN] Callback invoked when playback finishes naturally
     */
    onEnded?: () => void;
}

/**
 * [KO] `Sound2D`와 `Sound3D`가 공유하는 Web Audio 재생 상태 머신 코어입니다.
 * [EN] Shared Web Audio playback state machine core used by both `Sound2D` and `Sound3D`.
 * @internal
 */
class SoundPlaybackCore {
    #listener: SoundListener;
    #gainNode: GainNode;
    #buffer: AudioBuffer | null = null;
    #source: AudioBufferSourceNode | null = null;

    #volume: number = 1.0;
    #loop: boolean = false;
    #playbackRate: number = 1.0;
    #isPlaying: boolean = false;
    #startedAt: number = 0;
    #offset: number = 0;
    #destroyed: boolean = false;
    #pendingAutoPlay: boolean = false;

    #loadAbortController: AbortController | null = null;
    #onEnded: (() => void) | null = null;

    constructor(listener: SoundListener, outputNode: AudioNode) {
        this.#listener = listener;
        this.#gainNode = listener.context.createGain();
        this.#gainNode.gain.value = this.#volume;
        this.#gainNode.connect(outputNode);
    }

    get listener(): SoundListener {
        return this.#listener;
    }

    get gainNode(): GainNode {
        return this.#gainNode;
    }

    get buffer(): AudioBuffer | null {
        return this.#buffer;
    }

    get volume(): number {
        return this.#volume;
    }

    set volume(value: number) {
        validateNumber(value);
        const clamped = value < 0 ? 0 : value;
        this.#volume = clamped;
        if (!this.#destroyed) {
            this.#gainNode.gain.value = clamped;
        }
    }

    get loop(): boolean {
        return this.#loop;
    }

    set loop(value: boolean) {
        this.#loop = Boolean(value);
        if (this.#source) {
            this.#source.loop = this.#loop;
        }
    }

    get playbackRate(): number {
        return this.#playbackRate;
    }

    set playbackRate(value: number) {
        validatePositiveNumberRange(value, Number.MIN_VALUE);
        if (this.#isPlaying && this.#source) {
            const now = this.#listener.context.currentTime;
            const elapsed = Math.max(0, (now - this.#startedAt) * this.#playbackRate);
            this.#offset = this.#normalizeOffset(this.#offset + elapsed);
            this.#startedAt = now;
            this.#source.playbackRate.value = value;
        }
        this.#playbackRate = value;
    }

    get isPlaying(): boolean {
        return this.#isPlaying;
    }

    get destroyed(): boolean {
        return this.#destroyed;
    }

    get onEnded(): (() => void) | null {
        return this.#onEnded;
    }

    set onEnded(callback: (() => void) | null) {
        this.#onEnded = callback;
    }

    setBuffer(buffer: AudioBuffer | null): void {
        if (this.#destroyed) return;
        this.#pendingAutoPlay = false;
        this.#cancelPendingLoad();
        this.#applyBuffer(buffer);
    }

    applyOptions(options?: SoundPlaybackOptions): void {
        if (!options || this.#destroyed) return;
        if (options.volume !== undefined) this.volume = options.volume;
        if (options.loop !== undefined) this.loop = options.loop;
        if (options.playbackRate !== undefined) this.playbackRate = options.playbackRate;
        if (options.onEnded !== undefined) this.onEnded = options.onEnded;

        if (options.buffer) {
            this.setBuffer(options.buffer);
            if (options.autoPlay) {
                this.play();
            }
        } else if (options.url) {
            this.#pendingAutoPlay = Boolean(options.autoPlay);
            void this.#loadInternal(options.url)
                .then((buf) => {
                    if (this.#pendingAutoPlay && buf && !this.#destroyed) {
                        this.#pendingAutoPlay = false;
                        this.play();
                    }
                })
                .catch((err) => {
                    this.#pendingAutoPlay = false;
                    if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
                        return;
                    }
                    console.warn('Sound auto-load failed:', err);
                });
        }
    }

    async load(url: string, signal?: AbortSignal): Promise<AudioBuffer | null> {
        this.#pendingAutoPlay = false;
        return this.#loadInternal(url, signal);
    }

    play(delay: number = 0): void {
        this.#pendingAutoPlay = false;
        if (
            this.#destroyed ||
            this.#listener.destroyed ||
            this.#listener.context.state === 'closed' ||
            !this.#buffer
        ) {
            return;
        }
        validateNumber(delay);

        if (this.#isPlaying) {
            this.#stopSourceOnly();
        }

        const context = this.#listener.context;
        if (context.state === 'suspended') {
            void this.#listener.resume();
        }

        const duration = this.#buffer.duration;
        let safeOffset = this.#offset;
        if (duration > 0) {
            if (!this.#loop && safeOffset >= duration) {
                safeOffset = 0;
            } else if (this.#loop) {
                safeOffset = ((safeOffset % duration) + duration) % duration;
            } else {
                safeOffset = Math.max(0, safeOffset);
            }
        } else {
            safeOffset = 0;
        }

        const source = context.createBufferSource();
        source.buffer = this.#buffer;
        source.loop = this.#loop;
        source.playbackRate.value = this.#playbackRate;
        source.connect(this.#gainNode);

        source.onended = () => {
            if (this.#source !== source) return;
            this.#source = null;
            this.#isPlaying = false;
            this.#offset = 0;
            try {
                source.disconnect();
            } catch {
                // already disconnected
            }
            if (this.#onEnded) {
                this.#onEnded();
            }
        };

        const when = context.currentTime + Math.max(0, delay);
        source.start(when, safeOffset);

        this.#source = source;
        this.#startedAt = when;
        this.#offset = safeOffset;
        this.#isPlaying = true;
    }

    pause(): void {
        this.#pendingAutoPlay = false;
        if (this.#destroyed || !this.#isPlaying) return;
        const now = this.#listener.context.currentTime;
        const elapsed = Math.max(0, (now - this.#startedAt) * this.#playbackRate);
        this.#offset = this.#normalizeOffset(this.#offset + elapsed);
        this.#stopSourceOnly();
        this.#isPlaying = false;
    }

    stop(): void {
        this.#pendingAutoPlay = false;
        if (this.#destroyed) return;
        this.#stopSourceOnly();
        this.#offset = 0;
        this.#isPlaying = false;
    }

    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        this.#pendingAutoPlay = false;
        this.#cancelPendingLoad();
        this.#stopSourceOnly();
        this.#isPlaying = false;
        this.#offset = 0;
        this.#buffer = null;
        this.#onEnded = null;
        try {
            this.#gainNode.disconnect();
        } catch {
            // already disconnected
        }
    }

    #applyBuffer(buffer: AudioBuffer | null): void {
        if (this.#destroyed) return;
        if (this.#isPlaying) {
            this.#stopSourceOnly();
            this.#isPlaying = false;
        }
        this.#buffer = buffer;
        this.#offset = 0;
    }

    async #loadInternal(url: string, signal?: AbortSignal): Promise<AudioBuffer | null> {
        if (this.#destroyed) return null;

        this.#cancelPendingLoad();
        const internalController = new AbortController();
        this.#loadAbortController = internalController;
        const unlink = linkAbortSignal(signal, internalController);

        try {
            const decoded = await SoundLoader.load(
                this.#listener.context,
                url,
                internalController.signal
            );
            if (this.#destroyed || internalController.signal.aborted) {
                return null;
            }
            this.#applyBuffer(decoded);
            return decoded;
        } finally {
            unlink();
            if (this.#loadAbortController === internalController) {
                this.#loadAbortController = null;
            }
        }
    }

    #normalizeOffset(rawOffset: number): number {
        const duration = this.#buffer ? this.#buffer.duration : 0;
        if (duration <= 0) return 0;
        if (this.#loop) {
            return ((rawOffset % duration) + duration) % duration;
        }
        return Math.min(Math.max(0, rawOffset), duration);
    }

    #stopSourceOnly(): void {
        const source = this.#source;
        if (!source) return;
        this.#source = null;
        source.onended = null;
        try {
            source.stop();
        } catch {
            // ignore InvalidStateError if already stopped
        }
        try {
            source.disconnect();
        } catch {
            // already disconnected
        }
    }

    #cancelPendingLoad(): void {
        if (this.#loadAbortController) {
            this.#loadAbortController.abort();
            this.#loadAbortController = null;
        }
    }
}

Object.freeze(SoundPlaybackCore);
export default SoundPlaybackCore;
