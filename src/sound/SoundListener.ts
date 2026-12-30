import type PerspectiveCamera from "../camera/camera/PerspectiveCamera";
import validateNumber from "../runtimeChecker/validateFunc/validateNumber";
import consoleAndThrowError from "../utils/consoleAndThrowError";

/**
 * [KO] 3D 공간 사운드의 거리 감쇠 모델 상수입니다.
 * [EN] Distance attenuation model constants for 3D spatial sound.
 * @category Sound
 */
export const SOUND_DISTANCE_MODEL = Object.freeze({
    LINEAR: 'linear',
    INVERSE: 'inverse',
    EXPONENTIAL: 'exponential',
} as const);

/**
 * [KO] `SOUND_DISTANCE_MODEL`의 값 유니언 타입입니다.
 * [EN] Union type of `SOUND_DISTANCE_MODEL` values.
 * @category Sound
 */
export type SoundDistanceModel = (typeof SOUND_DISTANCE_MODEL)[keyof typeof SOUND_DISTANCE_MODEL];

/**
 * [KO] 3D 공간 사운드의 패닝 알고리즘 모델 상수입니다.
 * [EN] Panning algorithm model constants for 3D spatial sound.
 * @category Sound
 */
export const SOUND_PANNING_MODEL = Object.freeze({
    HRTF: 'HRTF',
    EQUALPOWER: 'equalpower',
} as const);

/**
 * [KO] `SOUND_PANNING_MODEL`의 값 유니언 타입입니다.
 * [EN] Union type of `SOUND_PANNING_MODEL` values.
 * @category Sound
 */
export type SoundPanningModel = (typeof SOUND_PANNING_MODEL)[keyof typeof SOUND_PANNING_MODEL];

/**
 * [KO] `SoundListener` 생성 옵션 인터페이스입니다.
 * [EN] Options interface for constructing a `SoundListener`.
 * @category Sound
 */
export interface SoundListenerOptions {
    /**
     * [KO] 외부에서 공유할 `AudioContext` (생략 시 내부에서 새로 생성하며 `destroy()` 시 함께 닫힘)
     * [EN] Optional external `AudioContext` to share (if omitted, creates and owns a new `AudioContext`)
     */
    context?: AudioContext;
    /**
     * [KO] 브라우저 Autoplay 정책으로 `suspended`된 경우 첫 사용자 제스처(`pointerdown`/`click`/`keydown`)에서 자동 `resume()`할지 여부 (기본값: `true`)
     * [EN] Whether to auto-resume on first user gesture when suspended by browser autoplay policy (default: `true`)
     */
    autoUnlock?: boolean;
    /**
     * [KO] 초기 마스터 볼륨 (`0` 이상, 기본값: `1.0`)
     * [EN] Initial master volume (`>= 0`, default: `1.0`)
     */
    masterVolume?: number;
}

const isAudioContext = (value: AudioContext | SoundListenerOptions): value is AudioContext =>
    'createGain' in value && typeof value.createGain === 'function';

const SYNC_EPSILON = 1e-5;

/**
 * [KO] 3D 공간에서 소리를 듣는 리스너(귀) 역할을 하며 `AudioContext`와 마스터 볼륨(`GainNode`)을 관리하는 클래스입니다.
 * [EN] Represents the audio listener in 3D space and manages the underlying `AudioContext` and master `GainNode`.
 *
 * ### Example
 * ```typescript
 * scene.soundListener.masterVolume = 0.8;
 * ```
 *
 * @see [Spatial Sound Example](/RedGPU/examples/3d/sound/spatialSound/)
 * @see [Forest Sound Example](/RedGPU/examples/3d/sound/forestSound/)
 * @category Sound
 */
class SoundListener {
    #context: AudioContext;
    #ownsContext: boolean;
    #masterGain: GainNode;
    #masterVolume: number = 1.0;
    #destroyed: boolean = false;
    #unlockAbortController: AbortController | null = null;

    #lastPosX: number = Number.NaN;
    #lastPosY: number = Number.NaN;
    #lastPosZ: number = Number.NaN;
    #lastFwdX: number = Number.NaN;
    #lastFwdY: number = Number.NaN;
    #lastFwdZ: number = Number.NaN;
    #lastUpX: number = Number.NaN;
    #lastUpY: number = Number.NaN;
    #lastUpZ: number = Number.NaN;

    /**
     * [KO] `SoundListener` 인스턴스를 생성합니다.
     * [EN] Creates a `SoundListener` instance.
     *
     * @param contextOrOptions -
     * [KO] 외부 `AudioContext` 또는 `SoundListenerOptions` 객체 (생략 가능)
     * [EN] Optional external `AudioContext` or `SoundListenerOptions` object
     */
    constructor(contextOrOptions?: AudioContext | SoundListenerOptions) {
        let externalContext: AudioContext | undefined;
        let autoUnlock = true;
        let initialVolume: number | undefined;

        if (contextOrOptions) {
            if (isAudioContext(contextOrOptions)) {
                externalContext = contextOrOptions;
            } else {
                externalContext = contextOrOptions.context;
                if (contextOrOptions.autoUnlock !== undefined) autoUnlock = contextOrOptions.autoUnlock;
                initialVolume = contextOrOptions.masterVolume;
            }
        }

        if (externalContext) {
            this.#context = externalContext;
            this.#ownsContext = false;
        } else {
            if (typeof AudioContext === 'undefined') {
                consoleAndThrowError('SoundListener requires Web Audio API (AudioContext is not available in this environment).');
            }
            this.#context = new AudioContext();
            this.#ownsContext = true;
        }

        this.#masterGain = this.#context.createGain();
        this.#masterGain.gain.value = this.#masterVolume;
        this.#masterGain.connect(this.#context.destination);

        if (initialVolume !== undefined) {
            this.masterVolume = initialVolume;
        }

        if (autoUnlock) {
            this.#bindAutoUnlock();
        }
    }

    /**
     * [KO] 내부 Web Audio `AudioContext`를 반환합니다.
     * [EN] Returns the underlying Web Audio `AudioContext`.
     */
    get context(): AudioContext {
        return this.#context;
    }

    /**
     * [KO] 모든 사운드가 연결되는 마스터 `GainNode`를 반환합니다.
     * [EN] Returns the master `GainNode` to which all sounds connect.
     */
    get masterGain(): GainNode {
        return this.#masterGain;
    }

    /**
     * [KO] 마스터 볼륨을 가져오거나 설정합니다. (`0` 이상, 기본값: `1.0`)
     * [EN] Gets or sets the master volume (`>= 0`, default: `1.0`).
     */
    get masterVolume(): number {
        return this.#masterVolume;
    }

    set masterVolume(value: number) {
        validateNumber(value);
        const clamped = value < 0 ? 0 : value;
        this.#masterVolume = clamped;
        if (!this.#destroyed) {
            this.#masterGain.gain.value = clamped;
        }
    }

    /**
     * [KO] `SoundListener`가 파기되었는지 여부를 반환합니다.
     * [EN] Returns whether this `SoundListener` has been destroyed.
     */
    get destroyed(): boolean {
        return this.#destroyed;
    }

    /**
     * [KO] 브라우저 Autoplay 정책으로 일시 정지(`suspended`)된 `AudioContext`를 재개합니다.
     * [EN] Resumes the `AudioContext` if it is currently suspended due to browser autoplay policy.
     */
    async resume(): Promise<void> {
        if (this.#destroyed) return;
        if (this.#context.state === 'suspended') {
            await this.#context.resume();
        }
        if (this.#context.state === 'running') {
            this.#clearAutoUnlock();
        }
    }

    /**
     * [KO] 카메라의 월드 위치와 뷰 행렬(`viewMatrix`)로부터 리스너 위치·시선(`forward`)·상단(`up`) 벡터를 Zero-GC로 동기화합니다.
     * [EN] Synchronizes listener position, forward, and up vectors from a camera's world position and `viewMatrix` (Zero-GC).
     *
     * @param camera -
     * [KO] 동기화할 `PerspectiveCamera` 또는 `OrthographicCamera` 인스턴스
     * [EN] `PerspectiveCamera` or `OrthographicCamera` instance to track
     */
    updateFromCamera(camera: PerspectiveCamera): void {
        if (this.#destroyed) return;

        const px = camera.x;
        const py = camera.y;
        const pz = camera.z;
        const v = camera.viewMatrix;
        const upX = v[1];
        const upY = v[5];
        const upZ = v[9];
        const fwdX = -v[2];
        const fwdY = -v[6];
        const fwdZ = -v[10];

        if (
            !Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz) ||
            !Number.isFinite(fwdX) || !Number.isFinite(fwdY) || !Number.isFinite(fwdZ) ||
            !Number.isFinite(upX) || !Number.isFinite(upY) || !Number.isFinite(upZ)
        ) {
            return;
        }

        const posChanged =
            !(Math.abs(px - this.#lastPosX) <= SYNC_EPSILON) ||
            !(Math.abs(py - this.#lastPosY) <= SYNC_EPSILON) ||
            !(Math.abs(pz - this.#lastPosZ) <= SYNC_EPSILON);

        const orientChanged =
            !(Math.abs(fwdX - this.#lastFwdX) <= SYNC_EPSILON) ||
            !(Math.abs(fwdY - this.#lastFwdY) <= SYNC_EPSILON) ||
            !(Math.abs(fwdZ - this.#lastFwdZ) <= SYNC_EPSILON) ||
            !(Math.abs(upX - this.#lastUpX) <= SYNC_EPSILON) ||
            !(Math.abs(upY - this.#lastUpY) <= SYNC_EPSILON) ||
            !(Math.abs(upZ - this.#lastUpZ) <= SYNC_EPSILON);

        if (!posChanged && !orientChanged) return;

        const listener = this.#context.listener;
        const now = this.#context.currentTime;

        if (posChanged) {
            if ('positionX' in listener && listener.positionX) {
                listener.positionX.setValueAtTime(px, now);
                listener.positionY.setValueAtTime(py, now);
                listener.positionZ.setValueAtTime(pz, now);
            } else if (typeof listener.setPosition === 'function') {
                listener.setPosition(px, py, pz);
            }
            this.#lastPosX = px;
            this.#lastPosY = py;
            this.#lastPosZ = pz;
        }

        if (orientChanged) {
            if ('forwardX' in listener && listener.forwardX) {
                listener.forwardX.setValueAtTime(fwdX, now);
                listener.forwardY.setValueAtTime(fwdY, now);
                listener.forwardZ.setValueAtTime(fwdZ, now);
                listener.upX.setValueAtTime(upX, now);
                listener.upY.setValueAtTime(upY, now);
                listener.upZ.setValueAtTime(upZ, now);
            } else if (typeof listener.setOrientation === 'function') {
                listener.setOrientation(fwdX, fwdY, fwdZ, upX, upY, upZ);
            }
            this.#lastFwdX = fwdX;
            this.#lastFwdY = fwdY;
            this.#lastFwdZ = fwdZ;
            this.#lastUpX = upX;
            this.#lastUpY = upY;
            this.#lastUpZ = upZ;
        }
    }

    /**
     * [KO] 마스터 `GainNode` 연결을 해제하고, 내부에서 생성한 `AudioContext`라면 닫아 리소스를 반환합니다.
     * [EN] Disconnects the master `GainNode` and closes the `AudioContext` if owned by this listener.
     */
    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        this.#clearAutoUnlock();
        try {
            this.#masterGain.disconnect();
        } catch {
            // already disconnected
        }
        if (this.#ownsContext && this.#context.state !== 'closed') {
            void this.#context.close();
        }
    }

    #bindAutoUnlock(): void {
        if (typeof window === 'undefined' || this.#context.state !== 'suspended') return;
        const controller = new AbortController();
        this.#unlockAbortController = controller;
        const {signal} = controller;

        const onUserGesture = () => {
            if (this.#destroyed) {
                this.#clearAutoUnlock();
                return;
            }
            void this.resume().catch(() => {
                // ignore if gesture was not sufficient; retry on next gesture
            });
        };

        window.addEventListener('pointerdown', onUserGesture, {signal});
        window.addEventListener('click', onUserGesture, {signal});
        window.addEventListener('keydown', onUserGesture, {signal});
    }

    #clearAutoUnlock(): void {
        if (this.#unlockAbortController) {
            this.#unlockAbortController.abort();
            this.#unlockAbortController = null;
        }
    }
}

Object.freeze(SoundListener);
export default SoundListener;
