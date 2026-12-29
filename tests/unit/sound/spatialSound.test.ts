import {mat4} from 'gl-matrix';
import {describe, expect, it, vi} from 'vitest';
import PerspectiveCamera from '../../../src/camera/camera/PerspectiveCamera';
import Scene from '../../../src/display/scene/Scene';
import Sound2D from '../../../src/sound/Sound2D';
import Sound3D from '../../../src/sound/Sound3D';
import SoundListener, {SOUND_DISTANCE_MODEL, SOUND_PANNING_MODEL} from '../../../src/sound/SoundListener';
import SoundLoader from '../../../src/sound/SoundLoader';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

const createMockAudioParam = (initial: number = 0) => {
    const param = {
        value: initial,
        setValueAtTime: vi.fn((val: number) => {
            param.value = val;
            return param;
        }),
    };
    return param;
};

const createMockAudioContext = () => {
    const createdSources: any[] = [];
    const createdGains: any[] = [];
    const createdPanners: any[] = [];

    const mockContext: any = {
        state: 'suspended',
        currentTime: 0,
        destination: {type: 'destination'},
        listener: {
            positionX: createMockAudioParam(0),
            positionY: createMockAudioParam(0),
            positionZ: createMockAudioParam(0),
            forwardX: createMockAudioParam(0),
            forwardY: createMockAudioParam(0),
            forwardZ: createMockAudioParam(-1),
            upX: createMockAudioParam(0),
            upY: createMockAudioParam(1),
            upZ: createMockAudioParam(0),
        },
        resume: vi.fn(async () => {
            mockContext.state = 'running';
        }),
        close: vi.fn(async () => {
            mockContext.state = 'closed';
        }),
        createGain: vi.fn(() => {
            const gainNode = {
                gain: createMockAudioParam(1),
                connect: vi.fn(),
                disconnect: vi.fn(),
            };
            createdGains.push(gainNode);
            return gainNode;
        }),
        createBufferSource: vi.fn(() => {
            const source: any = {
                buffer: null,
                loop: false,
                playbackRate: createMockAudioParam(1),
                onended: null,
                connect: vi.fn(),
                disconnect: vi.fn(),
                start: vi.fn(),
                stop: vi.fn(),
            };
            createdSources.push(source);
            return source;
        }),
        createPanner: vi.fn(() => {
            const panner: any = {
                panningModel: 'equalpower',
                distanceModel: 'inverse',
                refDistance: 1,
                maxDistance: 10000,
                rolloffFactor: 1,
                coneInnerAngle: 360,
                coneOuterAngle: 360,
                coneOuterGain: 0,
                positionX: createMockAudioParam(0),
                positionY: createMockAudioParam(0),
                positionZ: createMockAudioParam(0),
                orientationX: createMockAudioParam(1),
                orientationY: createMockAudioParam(0),
                orientationZ: createMockAudioParam(0),
                connect: vi.fn(),
                disconnect: vi.fn(),
            };
            createdPanners.push(panner);
            return panner;
        }),
        decodeAudioData: vi.fn(async () => ({duration: 10, sampleRate: 44100, length: 441000, numberOfChannels: 1})),
    };

    return {mockContext, createdSources, createdGains, createdPanners};
};

describe('Phase 12 3D Spatial Sound', () => {
    it('SoundListener가 카메라 위치·viewMatrix에서 forward/up을 정확히 동기화하고 정지 시 중복 호출을 스킵해야 한다', async () => {
        const {mockContext} = createMockAudioContext();
        const listener = new SoundListener(mockContext);

        // 외부 주입 컨텍스트는 destroy() 시 close()되지 않아야 함
        expect(listener.masterVolume).toBe(1.0);
        listener.masterVolume = 0.6;
        expect(listener.masterGain.gain.value).toBe(0.6);

        await listener.resume();
        expect(mockContext.resume).toHaveBeenCalledTimes(1);
        expect(mockContext.state).toBe('running');

        const camera = new PerspectiveCamera();
        camera.setPosition(0, 2, 10);
        camera.lookAt(0, 2, 0); // -Z 방향 주시, up = (0, 1, 0)

        listener.updateFromCamera(camera);
        expect(mockContext.listener.positionX.value).toBeCloseTo(0, 5);
        expect(mockContext.listener.positionY.value).toBeCloseTo(2, 5);
        expect(mockContext.listener.positionZ.value).toBeCloseTo(10, 5);
        expect(mockContext.listener.forwardX.value).toBeCloseTo(0, 5);
        expect(mockContext.listener.forwardY.value).toBeCloseTo(0, 5);
        expect(mockContext.listener.forwardZ.value).toBeCloseTo(-1, 5);
        expect(mockContext.listener.upY.value).toBeCloseTo(1, 5);

        // 동일 상태 재호출 시 AudioParam 중복 갱신 0회
        const prevCalls = mockContext.listener.positionX.setValueAtTime.mock.calls.length;
        listener.updateFromCamera(camera);
        expect(mockContext.listener.positionX.setValueAtTime.mock.calls.length).toBe(prevCalls);

        // +X 방향을 바라보도록 회전
        camera.lookAt(10, 2, 10);
        listener.updateFromCamera(camera);
        expect(mockContext.listener.forwardX.value).toBeCloseTo(1, 5);
        expect(mockContext.listener.forwardZ.value).toBeCloseTo(0, 5);

        listener.destroy();
        expect(listener.destroyed).toBe(true);
        expect(mockContext.close).not.toHaveBeenCalled();
    });

    it('Sound2D가 play/pause/오프셋 재개/playbackRate 변경/stop/onEnded/destroy를 정확히 처리해야 한다', () => {
        const {mockContext, createdSources} = createMockAudioContext();
        const listener = new SoundListener(mockContext);
        const sound = new Sound2D(listener);
        const fakeBuffer = {duration: 10} as AudioBuffer;
        const onEndedSpy = vi.fn();

        sound.setBuffer(fakeBuffer);
        sound.onEnded = onEndedSpy;
        sound.volume = 0.8;
        expect(sound.gainNode.gain.value).toBe(0.8);

        // 1. 재생 시작 (suspended -> 자동 resume)
        mockContext.currentTime = 1.0;
        sound.play();
        expect(sound.isPlaying).toBe(true);
        expect(mockContext.resume).toHaveBeenCalledTimes(1);
        expect(createdSources[0].start).toHaveBeenCalledWith(1.0, 0);

        // 2. 재생 중 2초 경과 후 playbackRate 2배속 변경 -> 1초 추가 경과 후 pause
        // 기대 오프셋: 2.0 * 1.0 + 1.0 * 2.0 = 4.0초
        mockContext.currentTime = 3.0;
        sound.playbackRate = 2.0;
        mockContext.currentTime = 4.0;
        sound.pause();
        expect(sound.isPlaying).toBe(false);
        expect(createdSources[0].onended).toBeNull(); // pause 시 onended 레이스 차단 확인
        expect(onEndedSpy).not.toHaveBeenCalled();

        // 3. 재개 시 4.0초 오프셋부터 시작
        mockContext.currentTime = 5.0;
        sound.play();
        expect(createdSources[1].start).toHaveBeenCalledWith(5.0, 4.0);

        // 4. 자연 종료 시 onEnded 1회 호출 및 상태 정리
        createdSources[1].onended();
        expect(sound.isPlaying).toBe(false);
        expect(onEndedSpy).toHaveBeenCalledTimes(1);

        // 5. stop 및 destroy 안전 동작
        sound.play();
        sound.stop();
        expect(sound.isPlaying).toBe(false);
        sound.destroy();
    });

    it('Sound3D가 PannerNode 기본값·속성·modelMatrix 월드 위치/방향 동기화를 정확히 수행해야 한다', () => {
        const {mockContext, createdPanners} = createMockAudioContext();
        const listener = new SoundListener(mockContext);
        const sound3D = new Sound3D(listener, 'Waterfall');

        const panner = createdPanners[0];
        expect(sound3D.panningModel).toBe(SOUND_PANNING_MODEL.HRTF);
        expect(sound3D.distanceModel).toBe(SOUND_DISTANCE_MODEL.INVERSE);
        expect(sound3D.refDistance).toBe(1);

        sound3D.panningModel = SOUND_PANNING_MODEL.EQUALPOWER;
        sound3D.distanceModel = SOUND_DISTANCE_MODEL.LINEAR;
        sound3D.refDistance = 3;
        sound3D.maxDistance = 50;
        sound3D.rolloffFactor = 1.5;
        sound3D.coneInnerAngle = 90;
        sound3D.coneOuterAngle = 180;
        sound3D.coneOuterGain = 0.2;

        expect(panner.panningModel).toBe('equalpower');
        expect(panner.distanceModel).toBe('linear');
        expect(panner.refDistance).toBe(3);
        expect(panner.maxDistance).toBe(50);
        expect(panner.rolloffFactor).toBe(1.5);
        expect(panner.coneInnerAngle).toBe(90);
        expect(panner.coneOuterAngle).toBe(180);
        expect(panner.coneOuterGain).toBe(0.2);

        // Y축 +90도 회전 + (5, 1, -3) 이동 행렬: 로컬 -Z가 월드 -X 방향을 향함
        const modelMatrix = mat4.create();
        mat4.translate(modelMatrix, modelMatrix, [5, 1, -3]);
        mat4.rotateY(modelMatrix, modelMatrix, Math.PI * 0.5);

        sound3D.updateFromMatrix(modelMatrix);
        expect(panner.positionX.value).toBeCloseTo(5, 5);
        expect(panner.positionY.value).toBeCloseTo(1, 5);
        expect(panner.positionZ.value).toBeCloseTo(-3, 5);
        expect(panner.orientationX.value).toBeCloseTo(-1, 5);
        expect(panner.orientationY.value).toBeCloseTo(0, 5);
        expect(panner.orientationZ.value).toBeCloseTo(0, 5);

        // 퇴화 스케일 0 행렬에서도 NaN 없이 기본 방향 (0, 0, -1) 폴백
        const zeroScaleMatrix = mat4.fromScaling(mat4.create(), [0, 0, 0]);
        zeroScaleMatrix[12] = 2;
        sound3D.updateFromMatrix(zeroScaleMatrix);
        expect(panner.orientationZ.value).toBeCloseTo(-1, 5);

        sound3D.destroy();
        expect(panner.disconnect).toHaveBeenCalled();
    });

    it('SoundLoader가 AudioContext별 캐싱과 AbortSignal 취소를 정확히 처리해야 한다', async () => {
        const {mockContext} = createMockAudioContext();
        const originalFetch = globalThis.fetch;

        const fetchSpy = vi.fn(async () => ({
            ok: true,
            status: 200,
            arrayBuffer: async () => new ArrayBuffer(16),
        }));
        globalThis.fetch = fetchSpy as unknown as typeof fetch;

        try {
            // 1. 사전 중단된 signal은 fetch 호출 없이 즉시 AbortError
            const aborted = new AbortController();
            aborted.abort();
            await expect(SoundLoader.load(mockContext, '/test/aborted.mp3', aborted.signal)).rejects.toMatchObject({
                name: 'AbortError',
            });
            expect(fetchSpy).not.toHaveBeenCalled();

            // 2. 동일 URL 2회 로드 시 2번째는 캐시 히트 (fetch 1회, decode 1회)
            const buf1 = await SoundLoader.load(mockContext, '/test/bgm.mp3');
            const buf2 = await SoundLoader.load(mockContext, '/test/bgm.mp3');
            expect(buf1).toBe(buf2);
            expect(fetchSpy).toHaveBeenCalledTimes(1);
            expect(mockContext.decodeAudioData).toHaveBeenCalledTimes(1);

            // 3. clear() 후 재로드 시 fetch 재실행
            SoundLoader.clear(mockContext);
            await SoundLoader.load(mockContext, '/test/bgm.mp3');
            expect(fetchSpy).toHaveBeenCalledTimes(2);
        } finally {
            globalThis.fetch = originalFetch;
            SoundLoader.clear(mockContext);
        }
    });

    it('Scene.soundListener 읽기 전용 Lazy Getter 공유·정리 및 Sound2D/Sound3D 생성자 옵션 + autoPlay 취소가 정상 동작해야 한다', async () => {
        const {mockContext, createdSources} = createMockAudioContext();
        const customListener = new SoundListener({context: mockContext, masterVolume: 0.5, autoUnlock: false});
        expect(customListener.masterVolume).toBe(0.5);
        customListener.destroy();

        const originalAudioContext = globalThis.AudioContext;
        const {mockContext: sceneCtx, createdSources: sceneSources} = createMockAudioContext();
        globalThis.AudioContext = vi.fn(function () {
            return sceneCtx;
        }) as unknown as typeof AudioContext;

        const originalFetch = globalThis.fetch;
        let resolveFetch: (() => void) | null = null;
        globalThis.fetch = vi.fn(() => new Promise((resolve) => {
            resolveFetch = () => resolve({
                ok: true,
                status: 200,
                arrayBuffer: async () => new ArrayBuffer(8),
            });
        })) as unknown as typeof fetch;

        try {
            // 실제 Scene 인스턴스는 생성 직후 soundListener를 만들지 않아야 함 (hasSoundListener === false)
            const scene = new Scene();
            expect(scene.hasSoundListener).toBe(false);
            const fakeBuffer = {duration: 5} as AudioBuffer;

            // Sound2D(scene, ...) 최초 호출 시 scene.soundListener 자동 지연 생성
            const bgm = new Sound2D(scene, {
                buffer: fakeBuffer,
                volume: 0.4,
                loop: true,
                autoPlay: true,
            });
            expect(scene.hasSoundListener).toBe(true);
            const sharedListener = scene.soundListener;
            expect(bgm.listener).toBe(sharedListener);
            expect(bgm.volume).toBe(0.4);
            expect(bgm.loop).toBe(true);
            expect(bgm.isPlaying).toBe(true);
            expect(sceneSources.length).toBe(1);
            expect(createdSources.length).toBe(0);

            // 동일 Scene으로 생성된 Sound3D는 같은 SoundListener를 공유
            const sfx3D = new Sound3D(scene, {
                name: 'Bell3D',
                buffer: fakeBuffer,
                panningModel: SOUND_PANNING_MODEL.EQUALPOWER,
                distanceModel: SOUND_DISTANCE_MODEL.LINEAR,
                refDistance: 4,
                rolloffFactor: 2,
                coneOuterGain: 0,
                volume: 0,
            });
            expect(sfx3D.listener).toBe(sharedListener);
            expect(sfx3D.name).toBe('Bell3D');
            expect(sfx3D.volume).toBe(0);
            expect(sfx3D.refDistance).toBe(4);
            expect(sfx3D.rolloffFactor).toBe(2);
            expect(sfx3D.coneOuterGain).toBe(0);

            // url + autoPlay: true 로딩 중 stop() 호출 시 예약 autoPlay 취소 확인
            const delayed = new Sound2D(scene, {url: '/test/delayed.mp3', autoPlay: true});
            delayed.stop();
            if (resolveFetch) (resolveFetch as () => void)();
            await new Promise((r) => setTimeout(r, 10));
            expect(delayed.isPlaying).toBe(false);
            delayed.destroy();

            bgm.destroy();
            sfx3D.destroy();
            scene.destroy();
            expect(scene.hasSoundListener).toBe(false);
            expect(sharedListener.destroyed).toBe(true);
            expect(() => scene.soundListener).toThrow();
        } finally {
            globalThis.fetch = originalFetch;
            globalThis.AudioContext = originalAudioContext;
            SoundLoader.clear(sceneCtx);
        }
    });

    it('Sound3D.clone() 복제, 로드 중 수동 setBuffer() 레이스 차단, 파괴된 리스너/closed 컨텍스트 가드가 정상 동작해야 한다', async () => {
        const {mockContext, createdSources} = createMockAudioContext();
        const listener = new SoundListener({context: mockContext, autoUnlock: false});
        const bufA = {duration: 3} as AudioBuffer;
        const bufB = {duration: 7} as AudioBuffer;

        // 1. Sound3D.clone()이 Sound3D 인스턴스와 모든 공간 오디오 속성·버퍼를 복제해야 함
        const original = new Sound3D(listener, {
            name: 'BirdOrigin',
            buffer: bufA,
            volume: 0.7,
            loop: true,
            playbackRate: 1.15,
            panningModel: SOUND_PANNING_MODEL.EQUALPOWER,
            distanceModel: SOUND_DISTANCE_MODEL.EXPONENTIAL,
            refDistance: 2.5,
            maxDistance: 80,
            rolloffFactor: 2.2,
            coneInnerAngle: 60,
            coneOuterAngle: 150,
            coneOuterGain: 0.25,
        });
        original.setPosition(3, 4, -5);

        const cloned = original.clone();
        expect(cloned).toBeInstanceOf(Sound3D);
        expect(cloned).not.toBe(original);
        expect(cloned.listener).toBe(listener);
        expect(cloned.name).toBe('BirdOrigin');
        expect(cloned.x).toBe(3);
        expect(cloned.y).toBe(4);
        expect(cloned.z).toBe(-5);
        expect(cloned.buffer).toBe(bufA);
        expect(cloned.volume).toBe(0.7);
        expect(cloned.loop).toBe(true);
        expect(cloned.playbackRate).toBe(1.15);
        expect(cloned.panningModel).toBe(SOUND_PANNING_MODEL.EQUALPOWER);
        expect(cloned.distanceModel).toBe(SOUND_DISTANCE_MODEL.EXPONENTIAL);
        expect(cloned.refDistance).toBe(2.5);
        expect(cloned.maxDistance).toBe(80);
        expect(cloned.rolloffFactor).toBe(2.2);
        expect(cloned.coneInnerAngle).toBe(60);
        expect(cloned.coneOuterAngle).toBe(150);
        expect(cloned.coneOuterGain).toBe(0.25);
        expect(cloned.isPlaying).toBe(false);

        // 2. url + autoPlay: true 로딩 중 수동 setBuffer(bufB) 또는 수동 load(otherUrl) 호출 시 자동 재생이 취소되어야 함
        const originalFetch = globalThis.fetch;
        let resolveFirst: (() => void) | null = null;
        let callCount = 0;
        globalThis.fetch = vi.fn(() => {
            callCount++;
            if (callCount === 1) {
                return new Promise((resolve) => {
                    resolveFirst = () => resolve({
                        ok: true,
                        status: 200,
                        arrayBuffer: async () => new ArrayBuffer(8),
                    });
                });
            }
            return Promise.resolve({
                ok: true,
                status: 200,
                arrayBuffer: async () => new ArrayBuffer(8),
            });
        }) as unknown as typeof fetch;

        try {
            const raceSound = new Sound2D(listener, {url: '/test/race.wav', autoPlay: true});
            raceSound.setBuffer(bufB);
            if (resolveFirst) (resolveFirst as () => void)();
            await new Promise((r) => setTimeout(r, 10));
            expect(raceSound.buffer).toBe(bufB);
            expect(raceSound.isPlaying).toBe(false);
            expect(raceSound.destroyed).toBe(false);
            raceSound.destroy();
            expect(raceSound.destroyed).toBe(true);

            // url + autoPlay 중 수동 load(otherUrl) 호출 시 autoPlay 취소 확인
            const overrideSound = new Sound2D(listener, {url: '/test/auto.wav', autoPlay: true});
            await overrideSound.load('/test/manual.wav');
            expect(overrideSound.isPlaying).toBe(false);
            overrideSound.destroy();
        } finally {
            globalThis.fetch = originalFetch;
            SoundLoader.clear(mockContext);
        }

        // 3. 파괴된 SoundListener 또는 closed AudioContext에서는 play()가 안전하게 무시되어야 함
        const beforeSources = createdSources.length;
        listener.destroy();
        cloned.play();
        expect(cloned.isPlaying).toBe(false);
        expect(createdSources.length).toBe(beforeSources);

        original.destroy();
        cloned.destroy();
        expect(original.destroyed).toBe(true);
        expect(cloned.destroyed).toBe(true);
    });
});
