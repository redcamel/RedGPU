import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] 3D Spatial Sound (HRTF 공간 음향) 예제
 * [EN] 3D Spatial Sound (HRTF Spatialization) Example
 *
 * [KO] Sound3D(3D 공간 음향)와 Sound2D(전역 효과음)를 최소 코드로 구성해 HRTF 방향감과 거리 감쇠를 시연합니다.
 * [EN] Demonstrates HRTF directional panning and distance attenuation with minimal Sound3D and Sound2D setup.
 */

const SOUND_URL = '../../../assets/sound/bell_loop.wav';
const COLOR_PLAYING = [0.13, 0.77, 0.37, 1.0];
const COLOR_IDLE = [0.22, 0.74, 0.97, 1.0];

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.0;
        controller.tilt = -22;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 22000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.7;
        view.grid = true;
        redGPUContext.addView(view);

        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000));

        // [KO] 3D 음원 생성 및 공전 구체에 부착
        // [EN] Create Sound3D and attach it to the orbiting emitter mesh
        const emitter = createEmitterMesh(redGPUContext, scene);
        const sound3D = new RedGPU.Sound.Sound3D(scene, {
            url: SOUND_URL,
            loop: true,
            autoPlay: true,
            refDistance: 4.0,
            rolloffFactor: 2.0,
        });
        emitter.addChild(sound3D);

        // [KO] 전역 2D 효과음 생성
        // [EN] Create global 2D sound
        const sound2D = new RedGPU.Sound.Sound2D(scene, {url: SOUND_URL, volume: 0.4});

        createAudioUnlockButton(scene.soundListener);
        const updateIndicator = createAudioIndicator(redGPUContext, scene, emitter, sound3D);
        const orbit = {autoOrbit: true, orbitRadius: 3.8, orbitSpeed: 0.7};

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (orbit.autoOrbit) {
                const angle = time * 0.001 * orbit.orbitSpeed;
                emitter.setPosition(
                    Math.sin(angle) * orbit.orbitRadius,
                    0.6 + Math.sin(angle * 2) * 0.6,
                    Math.cos(angle) * orbit.orbitRadius
                );
            }
            updateIndicator();
        });

        renderTestPane(redGPUContext, sound3D, sound2D, orbit);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createEmitterMesh = (redGPUContext, scene) => {
    const material = new RedGPU.Material.PBRMaterial(redGPUContext);
    material.baseColorFactor = COLOR_IDLE;
    material.metallicFactor = 0.85;
    material.roughnessFactor = 0.16;

    const mesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.5, 24, 24),
        material
    );
    scene.addChild(mesh);
    return mesh;
};

const createAudioIndicator = (redGPUContext, scene, emitter, sound3D) => {
    const pulseMaterial = new RedGPU.Material.ColorMaterial(redGPUContext, '#22c55e');
    pulseMaterial.opacity = 0.65;
    pulseMaterial.transparent = true;

    const pulseRing = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Torus(redGPUContext, 1.0, 0.04, 48, 12),
        pulseMaterial
    );
    pulseRing.visible = false;
    scene.addChild(pulseRing);

    let prevAudible = false;

    return () => {
        const isAudible = sound3D.isPlaying && sound3D.listener.context.state === 'running';
        if (isAudible) {
            const beatPhase = (sound3D.listener.context.currentTime * 2.0) % 1.0;
            const ringScale = 0.5 + beatPhase * 2.4;
            pulseRing.visible = true;
            pulseRing.setPosition(emitter.x, emitter.y, emitter.z);
            pulseRing.setScale(ringScale, ringScale, ringScale);
            pulseMaterial.opacity = (1.0 - beatPhase) * 0.8;
        } else {
            pulseRing.visible = false;
        }

        if (isAudible === prevAudible) return;
        prevAudible = isAudible;
        emitter.material.baseColorFactor = isAudible ? COLOR_PLAYING : COLOR_IDLE;
    };
};

const createAudioUnlockButton = (listener) => {
    if (!listener || listener.context.state === 'running') return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'redgpu-sound-cta';
    btn.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
        </svg>
        <span>Start Sound</span>
    `;

    const cleanup = () => {
        listener.context.removeEventListener('statechange', onStateChange);
        btn.remove();
    };
    const onStateChange = () => {
        if (listener.context.state === 'running') cleanup();
    };

    btn.addEventListener('click', () => {
        void listener.resume();
    });
    listener.context.addEventListener('statechange', onStateChange);
    document.body.appendChild(btn);
};

const renderTestPane = (redGPUContext, sound3D, sound2D, orbit) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const playbackFolder = pane.addFolder({title: 'Playback', expanded: true});
            playbackFolder.addButton({title: 'Play 3D'}).on('click', () => sound3D.play());
            playbackFolder.addButton({title: 'Pause 3D'}).on('click', () => sound3D.pause());
            playbackFolder.addButton({title: 'Stop 3D'}).on('click', () => sound3D.stop());
            playbackFolder.addButton({title: 'Play 2D (Global)'}).on('click', () => sound2D.play());
            playbackFolder.addBinding(sound3D.listener, 'masterVolume', {min: 0, max: 2, step: 0.05});
            playbackFolder.addBinding(sound3D, 'volume', {min: 0, max: 2, step: 0.05});
            playbackFolder.addBinding(sound3D, 'playbackRate', {min: 0.5, max: 2.0, step: 0.05});
            playbackFolder.addBinding(sound3D, 'loop');

            const spatialFolder = pane.addFolder({title: 'Sound3D', expanded: true});
            spatialFolder.addBinding(sound3D, 'panningModel', {
                options: {
                    HRTF: RedGPU.Sound.SOUND_PANNING_MODEL.HRTF,
                    equalpower: RedGPU.Sound.SOUND_PANNING_MODEL.EQUALPOWER,
                }
            });
            spatialFolder.addBinding(sound3D, 'distanceModel', {
                options: {
                    inverse: RedGPU.Sound.SOUND_DISTANCE_MODEL.INVERSE,
                    linear: RedGPU.Sound.SOUND_DISTANCE_MODEL.LINEAR,
                    exponential: RedGPU.Sound.SOUND_DISTANCE_MODEL.EXPONENTIAL,
                }
            });
            spatialFolder.addBinding(sound3D, 'refDistance', {min: 0.5, max: 12, step: 0.25});
            spatialFolder.addBinding(sound3D, 'rolloffFactor', {min: 0, max: 5, step: 0.1});
            spatialFolder.addBinding(orbit, 'autoOrbit');
            spatialFolder.addBinding(orbit, 'orbitRadius', {min: 1.5, max: 10, step: 0.25});
            spatialFolder.addBinding(orbit, 'orbitSpeed', {min: 0.1, max: 2.5, step: 0.1});
        }
    });
};
