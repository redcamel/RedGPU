import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] 동적 RibbonTrail 실무 시나리오 예제 (검기 콤보 · 유도 미사일 · 에너지 궤도)
 * [EN] Practical RibbonTrail scenarios example (Sword Slash Combo, Homing Missiles, Energy Orbs)
 *
 * [KO] Zero-GC 링 버퍼 기반 리본 트레일의 emitting 구간 제어, UV 스크롤 스트릭, 폭 테이퍼링, 파티클 스파크 조합을 시연합니다.
 * [EN] Demonstrates emitting-window control, UV-scrolling streak textures, width tapering, and particle spark combinations.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const smoothstep = (edge0, edge1, value) => {
    const normalized = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
    return normalized * normalized * (3 - 2 * normalized);
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 14;
        controller.tilt = -18;
        controller.pan = 20;

        const scene = new RedGPU.Display.Scene();

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.x = 6;
        directionalLight.y = 10;
        directionalLight.z = 8;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/the_sky_is_on_fire_1k.hdr',
            15000
        );
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.7;
        view.grid = true;

        const streakTexture = new RedGPU.Resource.BitmapTexture(
            redGPUContext,
            '../../../assets/particle/ribbon_streak.png'
        );

        const swordRig = createSwordSlashScenario(redGPUContext, scene, streakTexture);
        const missileRig = createMissileScenario(redGPUContext, scene, streakTexture);
        const orbRig = createOrbScenario(redGPUContext, scene, streakTexture);

        const scenarios = {
            'Sword Slash': swordRig,
            'Homing Missiles': missileRig,
            'Energy Orbs': orbRig,
        };

        const state = {
            preset: 'Sword Slash',
            speed: 1.0,
            lifetime: 0.36,
            startWidth: 1.35,
            endWidth: 0.0,
            uvScrollSpeed: 2.2,
            useCameraFacing: true,
            blendMode: RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE,
        };

        let activeScenario = swordRig;
        let simulationTime = 0;
        let previousFrameTime = 0;
        const lutPreview = createLutPreview();

        const setScenario = (scenarioName) => {
            for (const [key, scenario] of Object.entries(scenarios)) {
                const isActive = key === scenarioName;
                scenario.setActive(isActive);
                if (!isActive) scenario.clear();
            }
            activeScenario = scenarios[scenarioName];
            if (scenarioName === 'Sword Slash') {
                state.lifetime = 0.36;
                state.startWidth = 1.35;
                state.uvScrollSpeed = 2.2;
                controller.distance = 13;
            } else if (scenarioName === 'Homing Missiles') {
                state.lifetime = 0.85;
                state.startWidth = 0.72;
                state.uvScrollSpeed = 3.0;
                controller.distance = 19;
            } else {
                state.lifetime = 0.7;
                state.startWidth = 0.8;
                state.uvScrollSpeed = 1.6;
                controller.distance = 17;
            }
            activeScenario.applyParams(state);
            lutPreview.update(activeScenario.lutEntries);
        };

        setScenario('Sword Slash');

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = previousFrameTime > 0 ? Math.min(0.05, (time - previousFrameTime) * 0.001) : 0.016;
            previousFrameTime = time;
            simulationTime += deltaTime * state.speed;
            activeScenario.update(simulationTime);
        });

        renderTestPane(redGPUContext, state, setScenario, () => activeScenario, lutPreview);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSwordSlashScenario = (redGPUContext, scene, streakTexture) => {
    const root = new RedGPU.Display.Group3D();
    scene.addChild(root);

    const handleMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    handleMat.baseColorFactor = [0.17, 0.19, 0.24, 1.0];
    handleMat.metallicFactor = 0.7;
    handleMat.roughnessFactor = 0.35;
    const handle = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.16, 1.1, 0.16),
        handleMat
    );
    handle.y = 0.55;
    root.addChild(handle);

    const guardMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    guardMat.baseColorFactor = [0.85, 0.64, 0.25, 1.0];
    guardMat.metallicFactor = 0.92;
    guardMat.roughnessFactor = 0.2;
    const guard = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.85, 0.14, 0.28),
        guardMat
    );
    guard.y = 1.12;
    root.addChild(guard);

    const bladeMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    bladeMat.baseColorFactor = [0.85, 0.91, 1.0, 1.0];
    bladeMat.metallicFactor = 0.95;
    bladeMat.roughnessFactor = 0.14;
    const blade = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.22, 3.6, 0.08),
        bladeMat
    );
    blade.y = 2.95;
    root.addChild(blade);

    const tipMarker = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.12, 12, 12),
        new RedGPU.Material.ColorMaterial(redGPUContext, '#c2f8ff')
    );
    tipMarker.y = 4.75;
    root.addChild(tipMarker);

    const midMarker = new RedGPU.Display.Group3D();
    midMarker.y = 3.55;
    root.addChild(midMarker);

    // 외곽 넓은 네온 검기 트레일 + 내부 밝은 코어 트레일
    const outerTrail = new RedGPU.Display.RibbonTrail(redGPUContext, 96);
    outerTrail.target = tipMarker;
    outerTrail.lifetime = 0.36;
    outerTrail.startWidth = 1.35;
    outerTrail.endWidth = 0.0;
    outerTrail.minVertexDistance = 0.05;
    outerTrail.material.diffuseTexture = streakTexture;
    outerTrail.material.uvTileX = 1.6;
    outerTrail.material.uvScrollSpeed = 2.2;
    const outerGradient = [
        {time: 0.0, color: [0.95, 0.98, 1.0, 1.0]},
        {time: 0.22, color: [0.22, 0.85, 1.0, 0.95]},
        {time: 0.65, color: [0.55, 0.18, 1.0, 0.55]},
        {time: 1.0, color: [0.18, 0.04, 0.45, 0.0]},
    ];
    outerTrail.colorOverLifetime.setGradient(outerGradient);
    scene.addChild(outerTrail);

    const coreTrail = new RedGPU.Display.RibbonTrail(redGPUContext, 96);
    coreTrail.target = midMarker;
    coreTrail.lifetime = 0.26;
    coreTrail.startWidth = 0.48;
    coreTrail.endWidth = 0.0;
    coreTrail.minVertexDistance = 0.05;
    coreTrail.material.diffuseTexture = streakTexture;
    coreTrail.material.uvTileX = 1.2;
    coreTrail.material.uvScrollSpeed = 2.8;
    const coreGradient = [
        {time: 0.0, color: [1.0, 1.0, 1.0, 1.0]},
        {time: 0.4, color: [0.65, 0.95, 1.0, 0.85]},
        {time: 1.0, color: [0.2, 0.5, 1.0, 0.0]},
    ];
    coreTrail.colorOverLifetime.setGradient(coreGradient);
    scene.addChild(coreTrail);

    // 베기 정점에서 터지는 타격 스파크 (Stretched Billboard)
    const hitSparks = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxParticles: 300});
    hitSparks.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;
    hitSparks.stretchLengthScale = 0.6;
    hitSparks.stretchSpeedScale = 0.22;
    hitSparks.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
    hitSparks.shape.radius = 0.25;
    hitSparks.emission.rate = 0;
    hitSparks.lifetimeRange = [0.22, 0.45];
    hitSparks.speedRange = [6.0, 13.0];
    hitSparks.startSizeRange = [0.14, 0.24];
    hitSparks.endSizeRange = [0.02, 0.06];
    hitSparks.gravity = [0, -9.8, 0];
    hitSparks.drag = 1.6;
    hitSparks.colorOverLifetime.setGradient([
        {time: 0.0, color: [1.0, 0.98, 0.88, 1.0]},
        {time: 0.4, color: [0.4, 0.88, 1.0, 0.9]},
        {time: 1.0, color: [0.3, 0.2, 1.0, 0.0]},
    ]);
    scene.addChild(hitSparks);

    const trails = [outerTrail, coreTrail];
    let lastBurstComboIndex = -1;

    return {
        lutEntries: [
            {name: 'Outer Trail', stops: outerGradient},
            {name: 'Core Trail', stops: coreGradient},
        ],
        setActive: (isActive) => {
            root.visible = isActive;
            outerTrail.visible = isActive;
            coreTrail.visible = isActive;
            hitSparks.visible = isActive;
        },
        clear: () => {
            outerTrail.clear();
            coreTrail.clear();
            hitSparks.reset();
            lastBurstComboIndex = -1;
        },
        applyParams: (params) => {
            outerTrail.lifetime = params.lifetime;
            coreTrail.lifetime = params.lifetime * 0.72;
            outerTrail.startWidth = params.startWidth;
            coreTrail.startWidth = params.startWidth * 0.36;
            trails.forEach((trail) => {
                trail.endWidth = params.endWidth;
                trail.useCameraFacing = params.useCameraFacing;
                trail.material.uvScrollSpeed = params.uvScrollSpeed;
                trail.material.blendMode = params.blendMode;
            });
        },
        update: (elapsedSeconds) => {
            // 3연타 검기 콤보 (각 타격 0.95초)
            const stepDuration = 0.95;
            const comboIndex = Math.floor(elapsedSeconds / stepDuration);
            const stage = comboIndex % 3;
            const localProgress = (elapsedSeconds % stepDuration) / stepDuration;

            // 0.16 ~ 0.56 구간만 고속 베기 + 트레일 활성화
            const swing = smoothstep(0.16, 0.56, localProgress);
            const isSwinging = localProgress >= 0.14 && localProgress <= 0.62;
            outerTrail.emitting = isSwinging;
            coreTrail.emitting = isSwinging;

            if (stage === 0) {
                // 1타: 대각 하향 베기
                root.rotationX = -55 + swing * 125;
                root.rotationY = -65 + swing * 135;
                root.rotationZ = -35 + swing * 55;
            } else if (stage === 1) {
                // 2타: 역횡베기
                root.rotationX = 55 - swing * 35;
                root.rotationY = 95 - swing * 195;
                root.rotationZ = 78;
            } else {
                // 3타: 360도 회전 베기
                root.rotationX = 72;
                root.rotationY = -120 + swing * 360;
                root.rotationZ = 15;
            }

            // 베기 정점 통과 시 타격 스파크 버스트
            if (localProgress >= 0.36 && lastBurstComboIndex !== comboIndex) {
                lastBurstComboIndex = comboIndex;
                const tipMatrix = tipMarker.modelMatrix;
                hitSparks.setPosition(tipMatrix[12], tipMatrix[13], tipMatrix[14]);
                hitSparks.burst(28);
            }
        },
    };
};

const createMissileScenario = (redGPUContext, scene, streakTexture) => {
    const missiles = [];
    const trails = [];
    const thrusters = [];

    const bodyGeometry = new RedGPU.Primitive.Cylinder(redGPUContext, 0.16, 0.16, 1.35, 12);
    const noseGeometry = new RedGPU.Primitive.Cylinder(redGPUContext, 0.01, 0.16, 0.45, 12);
    const bodyMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    bodyMaterial.baseColorFactor = [0.81, 0.85, 0.90, 1.0];
    bodyMaterial.metallicFactor = 0.88;
    bodyMaterial.roughnessFactor = 0.22;
    const noseColors = [
        [1.0, 0.33, 0.20, 1.0],
        [0.20, 0.78, 1.0, 1.0],
    ];
    const gradients = [
        [
            {time: 0.0, color: [1.0, 0.98, 0.82, 1.0]},
            {time: 0.18, color: [1.0, 0.52, 0.12, 0.95]},
            {time: 0.55, color: [0.85, 0.25, 0.08, 0.55]},
            {time: 1.0, color: [0.25, 0.22, 0.28, 0.0]},
        ],
        [
            {time: 0.0, color: [0.95, 1.0, 1.0, 1.0]},
            {time: 0.22, color: [0.2, 0.82, 1.0, 0.95]},
            {time: 0.65, color: [0.15, 0.35, 0.95, 0.5]},
            {time: 1.0, color: [0.1, 0.14, 0.32, 0.0]},
        ],
    ];

    for (let i = 0; i < 2; i++) {
        const holder = new RedGPU.Display.Group3D();
        scene.addChild(holder);

        const body = new RedGPU.Display.Mesh(redGPUContext, bodyGeometry, bodyMaterial);
        body.rotationX = 90;
        holder.addChild(body);

        const noseMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        noseMat.baseColorFactor = noseColors[i];
        noseMat.metallicFactor = 0.78;
        noseMat.roughnessFactor = 0.22;
        const nose = new RedGPU.Display.Mesh(
            redGPUContext,
            noseGeometry,
            noseMat
        );
        nose.rotationX = 90;
        nose.z = 0.9;
        holder.addChild(nose);

        const nozzle = new RedGPU.Display.Group3D();
        nozzle.z = -0.75;
        holder.addChild(nozzle);

        const trail = new RedGPU.Display.RibbonTrail(redGPUContext, 128);
        trail.target = nozzle;
        trail.lifetime = 0.85;
        trail.startWidth = 0.72;
        trail.endWidth = 0.0;
        trail.minVertexDistance = 0.07;
        trail.material.diffuseTexture = streakTexture;
        trail.material.uvTileX = 2.4;
        trail.material.uvScrollSpeed = 3.0;
        trail.colorOverLifetime.setGradient(gradients[i]);
        scene.addChild(trail);

        const thruster = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxParticles: 200});
        thruster.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.POINT;
        thruster.emission.rate = 55;
        thruster.lifetimeRange = [0.18, 0.35];
        thruster.speedRange = [0.6, 1.6];
        thruster.startSizeRange = [0.22, 0.36];
        thruster.endSizeRange = [0.02, 0.08];
        thruster.gravity = [0, 0, 0];
        thruster.colorOverLifetime.setGradient(gradients[i]);
        scene.addChild(thruster);

        missiles.push({holder, nozzle});
        trails.push(trail);
        thrusters.push(thruster);
    }

    const evaluatePosition = (missileIndex, elapsedSeconds) => {
        const phase = missileIndex * Math.PI;
        const x = Math.sin(elapsedSeconds * 1.45 + phase) * 7.2;
        const y = Math.sin(elapsedSeconds * 2.9 + phase * 0.5) * 2.1;
        const z = Math.cos(elapsedSeconds * 1.45 + phase) * 5.8 + Math.sin(elapsedSeconds * 0.8 + phase) * 2.2;
        return [x, y, z];
    };

    return {
        lutEntries: [
            {name: 'Fire Missile', stops: gradients[0]},
            {name: 'Plasma Missile', stops: gradients[1]},
        ],
        setActive: (isActive) => {
            missiles.forEach((missile) => {
                missile.holder.visible = isActive;
            });
            trails.forEach((trail) => {
                trail.visible = isActive;
            });
            thrusters.forEach((emitter) => {
                emitter.visible = isActive;
                emitter.emission.rate = isActive ? 55 : 0;
            });
        },
        clear: () => {
            trails.forEach((trail) => trail.clear());
            thrusters.forEach((emitter) => emitter.reset());
        },
        applyParams: (params) => {
            trails.forEach((trail) => {
                trail.lifetime = params.lifetime;
                trail.startWidth = params.startWidth;
                trail.endWidth = params.endWidth;
                trail.useCameraFacing = params.useCameraFacing;
                trail.material.uvScrollSpeed = params.uvScrollSpeed;
                trail.material.blendMode = params.blendMode;
            });
        },
        update: (elapsedSeconds) => {
            const RAD_TO_DEG = 180 / Math.PI;
            for (let i = 0; i < missiles.length; i++) {
                const [x, y, z] = evaluatePosition(i, elapsedSeconds);
                const [nextX, nextY, nextZ] = evaluatePosition(i, elapsedSeconds + 0.04);
                const deltaX = nextX - x;
                const deltaY = nextY - y;
                const deltaZ = nextZ - z;
                const holder = missiles[i].holder;
                holder.setPosition(x, y, z);
                holder.rotationY = Math.atan2(deltaX, deltaZ) * RAD_TO_DEG;
                holder.rotationX = -Math.atan2(deltaY, Math.hypot(deltaX, deltaZ)) * RAD_TO_DEG;

                const nozzleMatrix = missiles[i].nozzle.modelMatrix;
                thrusters[i].setPosition(nozzleMatrix[12], nozzleMatrix[13], nozzleMatrix[14]);
            }
        },
    };
};

const createOrbScenario = (redGPUContext, scene, streakTexture) => {
    const colors = ['#7ef9ff', '#ff9d4d', '#6bffb8'];
    const sphereGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.24, 16, 16);
    const orbs = colors.map((hex) => {
        const orb = new RedGPU.Display.Mesh(
            redGPUContext,
            sphereGeometry,
            new RedGPU.Material.ColorMaterial(redGPUContext, hex)
        );
        scene.addChild(orb);
        return orb;
    });

    const gradients = [
        [
            {time: 0.0, color: [0.95, 1.0, 1.0, 1.0]},
            {time: 0.3, color: [0.25, 0.88, 1.0, 0.95]},
            {time: 1.0, color: [0.05, 0.08, 0.45, 0.0]},
        ],
        [
            {time: 0.0, color: [1.0, 0.96, 0.78, 1.0]},
            {time: 0.35, color: [1.0, 0.45, 0.15, 0.95]},
            {time: 1.0, color: [0.35, 0.05, 0.35, 0.0]},
        ],
        [
            {time: 0.0, color: [0.92, 1.0, 0.95, 1.0]},
            {time: 0.35, color: [0.2, 1.0, 0.62, 0.9]},
            {time: 1.0, color: [0.05, 0.45, 0.55, 0.0]},
        ],
    ];

    const trails = orbs.map((orb, index) => {
        const trail = new RedGPU.Display.RibbonTrail(redGPUContext, 128);
        trail.target = orb;
        trail.lifetime = 0.7;
        trail.startWidth = 0.8;
        trail.endWidth = 0.0;
        trail.minVertexDistance = 0.06;
        trail.material.diffuseTexture = streakTexture;
        trail.material.uvTileX = 1.8;
        trail.material.uvScrollSpeed = 1.6;
        trail.colorOverLifetime.setGradient(gradients[index]);
        scene.addChild(trail);
        return trail;
    });

    return {
        lutEntries: [
            {name: 'Cyan Orb', stops: gradients[0]},
            {name: 'Amber Orb', stops: gradients[1]},
            {name: 'Mint Orb', stops: gradients[2]},
        ],
        setActive: (isActive) => {
            orbs.forEach((orb) => {
                orb.visible = isActive;
            });
            trails.forEach((trail) => {
                trail.visible = isActive;
            });
        },
        clear: () => trails.forEach((trail) => trail.clear()),
        applyParams: (params) => {
            trails.forEach((trail) => {
                trail.lifetime = params.lifetime;
                trail.startWidth = params.startWidth;
                trail.endWidth = params.endWidth;
                trail.useCameraFacing = params.useCameraFacing;
                trail.material.uvScrollSpeed = params.uvScrollSpeed;
                trail.material.blendMode = params.blendMode;
            });
        },
        update: (elapsedSeconds) => {
            orbs[0].setPosition(Math.sin(elapsedSeconds * 2.2) * 5.2, Math.sin(elapsedSeconds * 4.4) * 1.9, Math.cos(elapsedSeconds * 2.2) * 5.2);
            orbs[1].setPosition(Math.cos(elapsedSeconds * 2.8 + 1.2) * 4.6, Math.cos(elapsedSeconds * 3.6) * 2.1, Math.sin(elapsedSeconds * 2.8 + 1.2) * 4.6);
            orbs[2].setPosition(Math.cos(elapsedSeconds * 4.8) * 6.4, -1.2 + Math.sin(elapsedSeconds * 2.4) * 0.6, Math.sin(elapsedSeconds * 4.8) * 6.4);
        },
    };
};

const createLutPreview = () => {
    const wrapper = document.createElement('div');
    wrapper.className = 'lut-preview';

    const update = (entries) => {
        wrapper.innerHTML = '';
        entries.forEach(({name, stops}) => {
            const item = document.createElement('div');
            item.className = 'lut-preview-item';

            const label = document.createElement('span');
            label.textContent = name;

            const bar = document.createElement('div');
            bar.className = 'lut-preview-bar';
            const cssStops = stops.map(({time, color}) => {
                const red = Math.round(color[0] * 255);
                const green = Math.round(color[1] * 255);
                const blue = Math.round(color[2] * 255);
                const alpha = Math.max(0.15, color[3]).toFixed(2);
                return `rgba(${red}, ${green}, ${blue}, ${alpha}) ${(time * 100).toFixed(0)}%`;
            }).join(', ');
            bar.style.backgroundImage = `linear-gradient(90deg, ${cssStops})`;

            item.append(label, bar);
            wrapper.appendChild(item);
        });
    };

    return {wrapper, update};
};

const renderTestPane = (redGPUContext, state, setScenario, getActiveScenario, lutPreview) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const syncParams = () => getActiveScenario().applyParams(state);

            const scenarioFolder = pane.addFolder({title: 'Scenario', expanded: true});
            scenarioFolder.addBinding(state, 'preset', {
                options: {
                    'Sword Slash': 'Sword Slash',
                    'Homing Missiles': 'Homing Missiles',
                    'Energy Orbs': 'Energy Orbs',
                }
            }).on('change', (ev) => {
                setScenario(ev.value);
                pane.refresh();
            });
            scenarioFolder.addBinding(state, 'speed', {min: 0.0, max: 2.5, step: 0.1});
            scenarioFolder.addButton({title: 'Clear'}).on('click', () => getActiveScenario().clear());

            const trailFolder = pane.addFolder({title: 'Ribbon Trail', expanded: true});
            trailFolder.addBinding(state, 'lifetime', {min: 0.1, max: 2.0, step: 0.02}).on('change', syncParams);
            trailFolder.addBinding(state, 'startWidth', {min: 0.1, max: 2.5, step: 0.05}).on('change', syncParams);
            trailFolder.addBinding(state, 'endWidth', {min: 0.0, max: 1.0, step: 0.05}).on('change', syncParams);
            trailFolder.addBinding(state, 'useCameraFacing').on('change', syncParams);

            const materialFolder = pane.addFolder({title: 'Material', expanded: true});
            materialFolder.addBinding(state, 'blendMode', {
                options: RedGPU.Display.PARTICLE_BLEND_MODE,
            }).on('change', syncParams);
            materialFolder.addBinding(state, 'uvScrollSpeed', {
                min: -5.0,
                max: 5.0,
                step: 0.2
            }).on('change', syncParams);

            const lutFolder = pane.addFolder({title: 'Color LUT Preview', expanded: true});
            lutFolder.element.querySelector('.tp-fldv_c')?.appendChild(lutPreview.wrapper);
        }
    });
};
