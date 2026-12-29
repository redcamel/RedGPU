import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] Forest Spatial Sound (숲속 원형 산책 3D 공간 음향) 예제
 * [EN] Forest Spatial Sound (Circular Forest Walk 3D Audio) Example
 *
 * [KO] 카메라가 원형 숲길을 산책하며 좌·우 및 고·저로 배치된 새소리 Sound3D의 HRTF 방향감과 거리 감쇠를 체험합니다.
 * [EN] Walk along a circular forest trail as bird Sound3D emitters placed across left/right and low/high branches spatialize via HRTF.
 */

const BIRD_PRESETS = [
    {
        name: 'SPARROW (L · Low)',
        url: '../../../assets/sound/bird_sparrow.wav',
        color: '#38bdf8',
        angle: 0.55,
        radius: 11.2,
        y: 2.6,
        rate: 1.06,
        treeScale: 0.9
    },
    {
        name: 'CUCKOO (R · High)',
        url: '../../../assets/sound/bird_cuckoo.wav',
        color: '#facc15',
        angle: 1.75,
        radius: 18.2,
        y: 7.4,
        rate: 0.96,
        treeScale: 1.45
    },
    {
        name: 'ROBIN (R · Near)',
        url: '../../../assets/sound/bird_robin.wav',
        color: '#fb7185',
        angle: 3.05,
        radius: 16.6,
        y: 4.2,
        rate: 1.02,
        treeScale: 1.05
    },
    {
        name: 'SPARROW (L · High)',
        url: '../../../assets/sound/bird_sparrow.wav',
        color: '#38bdf8',
        angle: 4.35,
        radius: 10.2,
        y: 6.5,
        rate: 0.94,
        treeScale: 1.3
    },
    {
        name: 'CUCKOO (R · Near)',
        url: '../../../assets/sound/bird_cuckoo.wav',
        color: '#facc15',
        angle: 5.55,
        radius: 16.8,
        y: 3.8,
        rate: 1.08,
        treeScale: 1.0
    },
];

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        redGPUContext.backgroundColor.setColorByHEX('#7ea8be');

        const camera = new RedGPU.Camera.PerspectiveCamera();
        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, camera);
        redGPUContext.addView(view);

        const sunLight = new RedGPU.Light.DirectionalLight('#fff5e0', 1.4);
        sunLight.direction = [-0.6, -1.0, -0.4];
        scene.lightManager.addDirectionalLight(sunLight);

        createForestScene(redGPUContext, scene);
        const {birdSounds, updateRings} = createBirdSounds(redGPUContext, scene);
        createAudioUnlockButton(scene.soundListener);

        const WALK_SPEED = 0.22;
        const WALK_RADIUS = 14.0;
        const EYE_HEIGHT = 2.4;

        const audioConfig = {
            refDistance: 2.4,
            rolloffFactor: 2.4,
        };

        let walkAngle = 0;
        let lastTime = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = lastTime > 0 ? Math.min((time - lastTime) * 0.001, 0.1) : 0;
            lastTime = time;
            walkAngle += dt * WALK_SPEED;

            const camX = Math.cos(walkAngle) * WALK_RADIUS;
            const camZ = Math.sin(walkAngle) * WALK_RADIUS;
            const bobY = Math.sin(walkAngle * 14) * 0.07;
            camera.setPosition(camX, EYE_HEIGHT + bobY, camZ);

            const lookAngle = walkAngle + 0.35;
            camera.lookAt(
                Math.cos(lookAngle) * WALK_RADIUS,
                EYE_HEIGHT + 0.45,
                Math.sin(lookAngle) * WALK_RADIUS
            );

            updateRings(time * 0.001);
        });

        renderTestPane(redGPUContext, scene, birdSounds, audioConfig);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createForestScene = (redGPUContext, scene) => {
    const groundMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    groundMat.baseColorFactor = [0.16, 0.30, 0.15, 1.0];
    groundMat.roughnessFactor = 0.95;

    const ground = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Plane(redGPUContext, 120, 120),
        groundMat
    );
    ground.rotationX = -90;
    scene.addChild(ground);

    const trailMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    trailMat.baseColorFactor = [0.46, 0.36, 0.24, 1.0];
    trailMat.roughnessFactor = 0.95;

    const trail = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Torus(redGPUContext, 14.0, 1.5, 72, 8),
        trailMat
    );
    trail.scaleY = 0.03;
    trail.y = 0.02;
    scene.addChild(trail);

    const trunkGeo = new RedGPU.Primitive.Cylinder(redGPUContext, 0.22, 0.32, 2.2, 8);
    const crownLowerGeo = new RedGPU.Primitive.Cylinder(redGPUContext, 0.0, 1.7, 3.2, 9);
    const crownUpperGeo = new RedGPU.Primitive.Cylinder(redGPUContext, 0.0, 1.25, 2.6, 9);

    const trunkMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    trunkMat.baseColorFactor = [0.34, 0.22, 0.13, 1.0];
    trunkMat.roughnessFactor = 0.9;

    const foliageColors = [
        [0.12, 0.36, 0.18, 1.0],
        [0.16, 0.42, 0.20, 1.0],
        [0.10, 0.30, 0.16, 1.0],
    ];
    const foliageMats = foliageColors.map((rgba) => {
        const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
        mat.baseColorFactor = rgba;
        mat.roughnessFactor = 0.85;
        return mat;
    });

    const addTree = (x, z, scale, matIndex) => {
        const tree = new RedGPU.Display.Group3D();
        tree.setPosition(x, 0, z);
        tree.setScale(scale, scale, scale);

        const trunk = new RedGPU.Display.Mesh(redGPUContext, trunkGeo, trunkMat);
        trunk.y = 1.1;
        tree.addChild(trunk);

        const lower = new RedGPU.Display.Mesh(redGPUContext, crownLowerGeo, foliageMats[matIndex]);
        lower.y = 3.2;
        tree.addChild(lower);

        const upper = new RedGPU.Display.Mesh(redGPUContext, crownUpperGeo, foliageMats[matIndex]);
        upper.y = 4.9;
        tree.addChild(upper);

        scene.addChild(tree);
    };

    const hash = (n) => {
        const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return v - Math.floor(v);
    };

    for (let i = 0; i < 44; i++) {
        const isInner = i < 14;
        const baseRadius = isInner ? 2.5 + hash(i) * 6.5 : 19.0 + hash(i + 50) * 16.0;
        const angle = (i / (isInner ? 14 : 30)) * Math.PI * 2 + hash(i + 100) * 0.28;
        const scale = 0.8 + hash(i + 200) * 0.65;
        addTree(Math.cos(angle) * baseRadius, Math.sin(angle) * baseRadius, scale, i % foliageMats.length);
    }

    BIRD_PRESETS.forEach((preset, idx) => {
        addTree(
            Math.cos(preset.angle) * preset.radius,
            Math.sin(preset.angle) * preset.radius,
            preset.treeScale,
            idx % foliageMats.length
        );
    });
};

const createBirdSounds = (redGPUContext, scene) => {
    const birdGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.3, 16, 16);
    const ringGeo = new RedGPU.Primitive.Torus(redGPUContext, 1.0, 0.04, 36, 8);
    const rings = [];

    const birdSounds = BIRD_PRESETS.map((preset, idx) => {
        const x = Math.cos(preset.angle) * preset.radius;
        const z = Math.sin(preset.angle) * preset.radius;

        const marker = new RedGPU.Display.Mesh(
            redGPUContext,
            birdGeo,
            new RedGPU.Material.ColorMaterial(redGPUContext, preset.color)
        );
        marker.setPosition(x, preset.y, z);
        scene.addChild(marker);

        const sound = new RedGPU.Sound.Sound3D(scene, {
            url: preset.url,
            loop: true,
            autoPlay: true,
            volume: 1.0,
            playbackRate: preset.rate,
            refDistance: 2.4,
            rolloffFactor: 2.4,
            maxDistance: 30,
        });
        marker.addChild(sound);

        const ringMat = new RedGPU.Material.ColorMaterial(redGPUContext, preset.color);
        ringMat.transparent = true;
        ringMat.opacity = 0.6;
        const ring = new RedGPU.Display.Mesh(redGPUContext, ringGeo, ringMat);
        ring.setPosition(x, preset.y, z);
        ring.visible = false;
        scene.addChild(ring);
        rings.push({ring, ringMat, sound, phaseOffset: idx * 0.27, rate: preset.rate});

        const label = new RedGPU.Display.TextField3D(redGPUContext);
        label.text = preset.name;
        label.color = preset.color;
        label.worldSize = 0.45;
        label.useBillboard = true;
        label.setPosition(x, preset.y + 0.85, z);
        scene.addChild(label);

        return sound;
    });

    const updateRings = (timeSec) => {
        const isRunning = scene.hasSoundListener && scene.soundListener.context.state === 'running';
        for (let i = 0; i < rings.length; i++) {
            const item = rings[i];
            if (isRunning && item.sound.isPlaying) {
                const phase = (timeSec * 0.75 * item.rate + item.phaseOffset) % 1.0;
                const scale = 0.4 + phase * 2.2;
                item.ring.visible = true;
                item.ring.setScale(scale, scale, scale);
                item.ringMat.opacity = (1.0 - phase) * 0.75;
            } else {
                item.ring.visible = false;
            }
        }
    };

    return {birdSounds, updateRings};
};

const createAudioUnlockButton = (listener) => {
    if (!listener || listener.context.state === 'running') return;

    const style = document.createElement('style');
    style.textContent = `
        @keyframes redgpu-sound-pulse {
            0% { box-shadow: 0 12px 32px rgba(14, 165, 233, 0.45), 0 0 0 0 rgba(56, 189, 248, 0.65); }
            70% { box-shadow: 0 12px 32px rgba(14, 165, 233, 0.45), 0 0 0 18px rgba(56, 189, 248, 0); }
            100% { box-shadow: 0 12px 32px rgba(14, 165, 233, 0.45), 0 0 0 0 rgba(56, 189, 248, 0); }
        }
        .redgpu-sound-cta {
            position: fixed;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            z-index: 1000;
            display: inline-flex;
            align-items: center;
            gap: 10px;
            padding: 16px 32px;
            font-size: 16px;
            font-weight: 700;
            letter-spacing: 0.02em;
            color: #ffffff;
            background: linear-gradient(135deg, #10b981 0%, #0ea5e9 100%);
            border: 1.5px solid rgba(255, 255, 255, 0.45);
            border-radius: 999px;
            cursor: pointer;
            animation: redgpu-sound-pulse 2s infinite;
            transition: transform 0.18s ease, filter 0.18s ease;
        }
        .redgpu-sound-cta:hover {
            transform: translate(-50%, -50%) scale(1.06);
            filter: brightness(1.1);
        }
        .redgpu-sound-cta:active {
            transform: translate(-50%, -50%) scale(0.97);
        }
    `;
    document.head.appendChild(style);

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
        style.remove();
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

const renderTestPane = (redGPUContext, scene, birdSounds, audioConfig) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const audioFolder = pane.addFolder({title: 'Forest Audio', expanded: true});
            audioFolder.addButton({title: 'Play All'}).on('click', () => {
                birdSounds.forEach((s) => s.play());
            });
            audioFolder.addButton({title: 'Pause All'}).on('click', () => {
                birdSounds.forEach((s) => s.pause());
            });
            audioFolder.addBinding(scene.soundListener, 'masterVolume', {min: 0, max: 2, step: 0.05});
            audioFolder.addBinding(audioConfig, 'refDistance', {min: 0.5, max: 10, step: 0.2}).on('change', (ev) => {
                birdSounds.forEach((s) => {
                    s.refDistance = ev.value;
                });
            });
            audioFolder.addBinding(audioConfig, 'rolloffFactor', {min: 0.5, max: 5, step: 0.1}).on('change', (ev) => {
                birdSounds.forEach((s) => {
                    s.rolloffFactor = ev.value;
                });
            });
        }
    });
};
