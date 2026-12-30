import {mat4} from "gl-matrix";
import Group3D from "../display/group/Group3D";
import type Scene from "../display/scene/Scene";
import RenderViewStateData from "../display/view/core/RenderViewStateData";
import validateNumber from "../runtimeChecker/validateFunc/validateNumber";
import validateNumberRange from "../runtimeChecker/validateFunc/validateNumberRange";
import validatePositiveNumberRange from "../runtimeChecker/validateFunc/validatePositiveNumberRange";
import SoundPlaybackCore, {SoundPlaybackOptions} from "./core/SoundPlaybackCore";
import SoundListener, {
    SOUND_DISTANCE_MODEL,
    SOUND_PANNING_MODEL,
    SoundDistanceModel,
    SoundPanningModel
} from "./SoundListener";

/**
 * [KO] `Sound3D` 생성자 옵션 인터페이스입니다.
 * [EN] Constructor options interface for `Sound3D`.
 * @category Sound
 */
export interface Sound3DOptions extends SoundPlaybackOptions {
    /**
     * [KO] 씬 그래프 식별 이름
     * [EN] Optional scene graph node name
     */
    name?: string;
    /**
     * [KO] 패닝 알고리즘 모델 (`'HRTF'` | `'equalpower'`)
     * [EN] Spatialization panning model (`'HRTF'` | `'equalpower'`)
     */
    panningModel?: SoundPanningModel;
    /**
     * [KO] 거리 감쇠 모델 (`'linear'` | `'inverse'` | `'exponential'`)
     * [EN] Distance attenuation model (`'linear'` | `'inverse'` | `'exponential'`)
     */
    distanceModel?: SoundDistanceModel;
    /**
     * [KO] 감쇠 기준 거리 (기본값: `1`)
     * [EN] Reference distance (default: `1`)
     */
    refDistance?: number;
    /**
     * [KO] 감쇠 최대 거리 (기본값: `10000`)
     * [EN] Maximum distance (default: `10000`)
     */
    maxDistance?: number;
    /**
     * [KO] 거리 감쇠율 (기본값: `1`)
     * [EN] Rolloff factor (default: `1`)
     */
    rolloffFactor?: number;
    /**
     * [KO] 내부 콘 각도 (도, 기본값: `360`)
     * [EN] Inner cone angle in degrees (default: `360`)
     */
    coneInnerAngle?: number;
    /**
     * [KO] 외부 콘 각도 (도, 기본값: `360`)
     * [EN] Outer cone angle in degrees (default: `360`)
     */
    coneOuterAngle?: number;
    /**
     * [KO] 외부 콘 감쇠 비율 (`0`~`1`, 기본값: `0`)
     * [EN] Outer cone gain (`0`~`1`, default: `0`)
     */
    coneOuterGain?: number;
}

const SYNC_EPSILON = 1e-5;

/**
 * [KO] 3D 공간 좌표와 방향에 따라 HRTF 입체 패닝·거리 감쇠·지향성 콘을 적용하는 3D 공간 사운드 클래스입니다.
 * [KO] `Group3D`를 상속하므로 씬이나 `Mesh`의 자식으로 `addChild()` 부착 시 월드 변환이 자동 동기화됩니다.
 * [EN] 3D spatial sound class applying HRTF panning, distance attenuation, and directional cones via `PannerNode`.
 * [EN] Extends `Group3D` so it can be attached to a `Scene` or `Mesh` via `addChild()` for automatic transform tracking.
 *
 * ### Example
 * ```typescript
 * const sound3D = new RedGPU.Sound.Sound3D(scene, {
 *     url: '/assets/waterfall.mp3',
 *     loop: true,
 *     autoPlay: true,
 * });
 * mesh.addChild(sound3D);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/sound/spatialSound/"></iframe>
 *
 * @see [Spatial Sound Example](/RedGPU/examples/3d/sound/spatialSound/)
 * @see [Forest Sound Example](/RedGPU/examples/3d/sound/forestSound/)
 * @category Sound
 */
class Sound3D extends Group3D {
    #playback: SoundPlaybackCore;
    #pannerNode: PannerNode;
    #destroyed: boolean = false;

    #lastPosX: number = Number.NaN;
    #lastPosY: number = Number.NaN;
    #lastPosZ: number = Number.NaN;
    #lastDirX: number = Number.NaN;
    #lastDirY: number = Number.NaN;
    #lastDirZ: number = Number.NaN;

    /**
     * [KO] `Sound3D` 인스턴스를 생성합니다.
     * [EN] Creates a `Sound3D` instance.
     *
     * @param target -
     * [KO] `Scene` 또는 `SoundListener` (`Scene` 전달 시 `scene.soundListener`를 자동 지연 생성·공유)
     * [EN] `Scene` or `SoundListener` (lazily creates and shares `scene.soundListener` when a `Scene` is passed)
     * @param optionsOrName -
     * [KO] `Sound3DOptions` 객체 또는 씬 그래프 식별 이름 문자열 (선택)
     * [EN] Optional `Sound3DOptions` object or scene graph node name string
     */
    constructor(target: Scene | SoundListener, optionsOrName?: Sound3DOptions | string) {
        const options = typeof optionsOrName === 'string' ? undefined : optionsOrName;
        const name = typeof optionsOrName === 'string' ? optionsOrName : options?.name;
        super(name);

        const listener = target instanceof SoundListener ? target : target.soundListener;
        const context = listener.context;
        this.#pannerNode = context.createPanner();
        this.#pannerNode.panningModel = SOUND_PANNING_MODEL.HRTF;
        this.#pannerNode.distanceModel = SOUND_DISTANCE_MODEL.INVERSE;
        this.#pannerNode.refDistance = 1;
        this.#pannerNode.maxDistance = 10000;
        this.#pannerNode.rolloffFactor = 1;
        this.#pannerNode.coneInnerAngle = 360;
        this.#pannerNode.coneOuterAngle = 360;
        this.#pannerNode.coneOuterGain = 0;
        this.#pannerNode.connect(listener.masterGain);

        this.#playback = new SoundPlaybackCore(listener, this.#pannerNode);

        if (options) {
            if (options.panningModel !== undefined) this.panningModel = options.panningModel;
            if (options.distanceModel !== undefined) this.distanceModel = options.distanceModel;
            if (options.refDistance !== undefined) this.refDistance = options.refDistance;
            if (options.maxDistance !== undefined) this.maxDistance = options.maxDistance;
            if (options.rolloffFactor !== undefined) this.rolloffFactor = options.rolloffFactor;
            if (options.coneInnerAngle !== undefined) this.coneInnerAngle = options.coneInnerAngle;
            if (options.coneOuterAngle !== undefined) this.coneOuterAngle = options.coneOuterAngle;
            if (options.coneOuterGain !== undefined) this.coneOuterGain = options.coneOuterGain;
            this.#playback.applyOptions(options);
        }
    }

    /**
     * [KO] 연결된 `SoundListener`를 반환합니다.
     * [EN] Returns the associated `SoundListener`.
     */
    get listener(): SoundListener {
        return this.#playback.listener;
    }

    /**
     * [KO] 내부 Web Audio `PannerNode`를 반환합니다.
     * [EN] Returns the underlying Web Audio `PannerNode`.
     */
    get pannerNode(): PannerNode {
        return this.#pannerNode;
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
     * [KO] `Sound3D`가 파기되었는지 여부를 반환합니다.
     * [EN] Returns whether this `Sound3D` instance has been destroyed.
     */
    get destroyed(): boolean {
        return this.#destroyed;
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
     * [KO] 패닝 알고리즘 모델 (`'HRTF'` | `'equalpower'`)을 가져오거나 설정합니다.
     * [EN] Gets or sets the spatialization panning model (`'HRTF'` | `'equalpower'`).
     */
    get panningModel(): SoundPanningModel {
        return this.#pannerNode.panningModel;
    }

    set panningModel(value: SoundPanningModel) {
        this.#pannerNode.panningModel = value;
    }

    /**
     * [KO] 거리 감쇠 모델 (`'linear'` | `'inverse'` | `'exponential'`)을 가져오거나 설정합니다.
     * [EN] Gets or sets the distance attenuation model (`'linear'` | `'inverse'` | `'exponential'`).
     */
    get distanceModel(): SoundDistanceModel {
        return this.#pannerNode.distanceModel;
    }

    set distanceModel(value: SoundDistanceModel) {
        this.#pannerNode.distanceModel = value;
    }

    /**
     * [KO] 볼륨 감쇠가 시작되는 기준 거리를 가져오거나 설정합니다. (`0` 이상, 기본값: `1`)
     * [EN] Gets or sets the reference distance at which attenuation begins (`>= 0`, default: `1`).
     */
    get refDistance(): number {
        return this.#pannerNode.refDistance;
    }

    set refDistance(value: number) {
        validateNumber(value);
        this.#pannerNode.refDistance = value < 0 ? 0 : value;
    }

    /**
     * [KO] 감쇠가 적용되는 최대 거리를 가져오거나 설정합니다. (`0` 초과, 기본값: `10000`)
     * [EN] Gets or sets the maximum attenuation distance (`> 0`, default: `10000`).
     */
    get maxDistance(): number {
        return this.#pannerNode.maxDistance;
    }

    set maxDistance(value: number) {
        validatePositiveNumberRange(value, Number.MIN_VALUE);
        this.#pannerNode.maxDistance = value;
    }

    /**
     * [KO] 거리에 따른 볼륨 감소율(`rolloffFactor`)을 가져오거나 설정합니다. (`0` 이상, 기본값: `1`)
     * [EN] Gets or sets the rolloff factor controlling attenuation speed (`>= 0`, default: `1`).
     */
    get rolloffFactor(): number {
        return this.#pannerNode.rolloffFactor;
    }

    set rolloffFactor(value: number) {
        validateNumber(value);
        this.#pannerNode.rolloffFactor = value < 0 ? 0 : value;
    }

    /**
     * [KO] 지향성 사운드의 내부 콘 각도(도)를 가져오거나 설정합니다. (기본값: `360`)
     * [EN] Gets or sets the inner cone angle in degrees for directional audio (default: `360`).
     */
    get coneInnerAngle(): number {
        return this.#pannerNode.coneInnerAngle;
    }

    set coneInnerAngle(value: number) {
        validateNumberRange(value, 0, 360);
        this.#pannerNode.coneInnerAngle = value;
    }

    /**
     * [KO] 지향성 사운드의 외부 콘 각도(도)를 가져오거나 설정합니다. (기본값: `360`)
     * [EN] Gets or sets the outer cone angle in degrees for directional audio (default: `360`).
     */
    get coneOuterAngle(): number {
        return this.#pannerNode.coneOuterAngle;
    }

    set coneOuterAngle(value: number) {
        validateNumberRange(value, 0, 360);
        this.#pannerNode.coneOuterAngle = value;
    }

    /**
     * [KO] 외부 콘 바깥에서의 볼륨 비율(`0` ~ `1`)을 가져오거나 설정합니다. (기본값: `0`)
     * [EN] Gets or sets the gain outside the outer cone (`0` to `1`, default: `0`).
     */
    get coneOuterGain(): number {
        return this.#pannerNode.coneOuterGain;
    }

    set coneOuterGain(value: number) {
        validateNumberRange(value, 0, 1);
        this.#pannerNode.coneOuterGain = value;
    }

    /**
     * [KO] 디코딩된 `AudioBuffer`를 직접 설정합니다.
     * [EN] Assigns a decoded `AudioBuffer` directly.
     *
     * @param buffer -
     * [KO] 설정할 `AudioBuffer` 또는 `null`
     * [EN] `AudioBuffer` to assign or `null`
     * @returns
     * [KO] 메서드 체이닝을 위한 현재 `Sound3D` 인스턴스
     * [EN] Current `Sound3D` instance for method chaining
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
     * [KO] 로드가 완료된 현재 `Sound3D` 인스턴스 Promise
     * [EN] Promise resolving to the current `Sound3D` instance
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
     * [KO] 메서드 체이닝을 위한 현재 `Sound3D` 인스턴스
     * [EN] Current `Sound3D` instance for method chaining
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
     * [KO] 메서드 체이닝을 위한 현재 `Sound3D` 인스턴스
     * [EN] Current `Sound3D` instance for method chaining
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
     * [KO] 메서드 체이닝을 위한 현재 `Sound3D` 인스턴스
     * [EN] Current `Sound3D` instance for method chaining
     */
    stop(): this {
        this.#playback.stop();
        return this;
    }

    /**
     * [KO] 주어진 월드 모델 행렬(`modelMatrix`)에서 월드 위치와 전방 방향(`-Z`)을 추출해 `PannerNode`에 Zero-GC로 동기화합니다.
     * [EN] Extracts world position and forward direction (`-Z`) from a `modelMatrix` and syncs the `PannerNode` (Zero-GC).
     *
     * @param modelMatrix -
     * [KO] 월드 변환 행렬(`mat4`)
     * [EN] World transformation matrix (`mat4`)
     */
    updateFromMatrix(modelMatrix: mat4): void {
        if (this.#destroyed) return;

        const px = modelMatrix[12];
        const py = modelMatrix[13];
        const pz = modelMatrix[14];

        let dx = -modelMatrix[8];
        let dy = -modelMatrix[9];
        let dz = -modelMatrix[10];
        const lenSq = dx * dx + dy * dy + dz * dz;
        if (lenSq > 1e-12) {
            const invLen = 1 / Math.sqrt(lenSq);
            dx *= invLen;
            dy *= invLen;
            dz *= invLen;
        } else {
            dx = 0;
            dy = 0;
            dz = -1;
        }

        if (
            !Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz) ||
            !Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dz)
        ) {
            return;
        }

        const posChanged =
            !(Math.abs(px - this.#lastPosX) <= SYNC_EPSILON) ||
            !(Math.abs(py - this.#lastPosY) <= SYNC_EPSILON) ||
            !(Math.abs(pz - this.#lastPosZ) <= SYNC_EPSILON);

        const dirChanged =
            !(Math.abs(dx - this.#lastDirX) <= SYNC_EPSILON) ||
            !(Math.abs(dy - this.#lastDirY) <= SYNC_EPSILON) ||
            !(Math.abs(dz - this.#lastDirZ) <= SYNC_EPSILON);

        if (!posChanged && !dirChanged) return;

        const panner = this.#pannerNode;
        const now = this.#playback.listener.context.currentTime;

        if (posChanged) {
            if ('positionX' in panner && panner.positionX) {
                panner.positionX.setValueAtTime(px, now);
                panner.positionY.setValueAtTime(py, now);
                panner.positionZ.setValueAtTime(pz, now);
            } else if (typeof panner.setPosition === 'function') {
                panner.setPosition(px, py, pz);
            }
            this.#lastPosX = px;
            this.#lastPosY = py;
            this.#lastPosZ = pz;
        }

        if (dirChanged) {
            if ('orientationX' in panner && panner.orientationX) {
                panner.orientationX.setValueAtTime(dx, now);
                panner.orientationY.setValueAtTime(dy, now);
                panner.orientationZ.setValueAtTime(dz, now);
            } else if (typeof panner.setOrientation === 'function') {
                panner.setOrientation(dx, dy, dz);
            }
            this.#lastDirX = dx;
            this.#lastDirY = dy;
            this.#lastDirZ = dz;
        }
    }

    /**
     * [KO] 씬 그래프 렌더링 순회 시 월드 변환 행렬을 갱신하고 `PannerNode`에 자동 동기화합니다.
     * [EN] Updates the world transform during scene traversal and syncs the `PannerNode` automatically.
     *
     * @param renderViewStateData -
     * [KO] 현재 뷰의 렌더링 상태 데이터
     * [EN] Render state data of the current view
     */
    render(renderViewStateData: RenderViewStateData): void {
        super.render(renderViewStateData);
        if (!this.visible) return;
        this.updateFromMatrix(this.modelMatrix);
    }

    /**
     * [KO] 다른 `Sound3D` 인스턴스의 변환·오디오 파라미터·버퍼 및 하위 계층을 현재 인스턴스로 복사합니다.
     * [EN] Copies transform, spatial audio parameters, audio buffer, and optionally child hierarchy from another `Sound3D` instance.
     *
     * @param source -
     * [KO] 복사할 원본 `Sound3D` 인스턴스
     * [EN] Source `Sound3D` instance to copy from
     * @param recursive -
     * [KO] 자식 노드까지 재귀 복사할지 여부 (기본값: `true`)
     * [EN] Whether to recursively copy child nodes (default: `true`)
     * @returns
     * [KO] 현재 `Sound3D` 인스턴스
     * [EN] Current `Sound3D` instance
     */
    copy(source: this, recursive: boolean = true): this {
        if (source === this || this.#destroyed) return this;
        super.copy(source, recursive);
        this.volume = source.volume;
        this.loop = source.loop;
        this.playbackRate = source.playbackRate;
        this.panningModel = source.panningModel;
        this.distanceModel = source.distanceModel;
        this.refDistance = source.refDistance;
        this.maxDistance = source.maxDistance;
        this.rolloffFactor = source.rolloffFactor;
        this.coneInnerAngle = source.coneInnerAngle;
        this.coneOuterAngle = source.coneOuterAngle;
        this.coneOuterGain = source.coneOuterGain;
        this.setBuffer(source.buffer);
        return this;
    }

    /**
     * [KO] 현재 `Sound3D` 인스턴스를 동일한 `SoundListener`와 오디오 설정으로 복제합니다. (복제본은 자동 재생되지 않음)
     * [EN] Clones this `Sound3D` instance sharing the same `SoundListener` and spatial audio configuration (clone does not auto-play).
     *
     * @param recursive -
     * [KO] 자식 노드까지 재귀 복제할지 여부 (기본값: `true`)
     * [EN] Whether to recursively clone child nodes (default: `true`)
     * @returns
     * [KO] 복제된 `Sound3D` 인스턴스
     * [EN] Cloned `Sound3D` instance
     */
    clone(recursive: boolean = true): Sound3D {
        return new Sound3D(this.listener).copy(this, recursive);
    }

    /**
     * [KO] 오디오 노드·로딩을 정리하고 하위 자식 객체들도 함께 파기합니다.
     * [EN] Cleans up audio nodes, pending loads, and destroys child scene objects.
     */
    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        this.#playback.destroy();
        try {
            this.#pannerNode.disconnect();
        } catch {
            // already disconnected
        }
        super.destroy();
    }
}

Object.freeze(Sound3D);
export default Sound3D;
