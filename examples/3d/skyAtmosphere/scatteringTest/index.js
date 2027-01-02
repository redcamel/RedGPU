import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] SkyAtmosphere 재질별 산란 시연
 * [EN] SkyAtmosphere Material Scattering example
 *
 * [KO] 물리 기반 대기 산란 시스템과 공중 투시(Aerial Perspective) 효과가 다양한 객체 타입 및 재질(Instancing, glTF PBR, Phong, Color, Sprite3D, SpriteSheet3D, TextField3D, Line3D)에 거리에 따라 어떻게 동일하게 적용되는지 3/4 대각선 원근 그리드로 비교 시연합니다.
 * [EN] Demonstrates how physics-based atmospheric scattering and Aerial Perspective uniformly blend 8 object/material types (Instancing, glTF PBR, Phong, Color, Sprite3D, SpriteSheet3D, TextField3D, Line3D) into the atmosphere across distance in a 3/4 diagonal perspective grid.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);

        view.rawCamera.farClipping = 2000000;
        controller.pan = 20;
        controller.tilt = -12;
        controller.distance = 4200;
        controller.centerX = -240;
        controller.centerY = 160;
        controller.centerZ = -1600;
        controller.speedDistance = 120;
        controller.minDistance = 10;
        controller.maxDistance = 1000000;

        redGPUContext.addView(view);

        // [KO] 노을 시간대 지평선 태양 및 대기 산란 설정 (근경 선명도 vs 원경 노을 산란 대비 극대화)
        // [EN] Configure sunset horizon sun and atmospheric scattering (clear contrast between near objects and sunset-scattered far objects)
        const sunLight = new RedGPU.Light.DirectionalLight();
        sunLight.elevation = 3.5;
        sunLight.azimuth = -92;
        scene.lightManager.addDirectionalLight(sunLight);

        const skyAtmosphere = new RedGPU.Display.SkyAtmosphere(redGPUContext);
        skyAtmosphere.mieScatteringScale = 0.022;
        skyAtmosphere.cloudCoverage = 0.5;
        skyAtmosphere.cloudDensity = 0.55;
        view.skyAtmosphere = skyAtmosphere;

        createAerialPerspectiveGrid(redGPUContext, scene);

        const animState = {
            autoSunCycle: false,
            cycleSpeed: 4.0,
        };

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (lastTime === 0) lastTime = time;
            const deltaSec = Math.min((time - lastTime) * 0.001, 0.1);
            lastTime = time;

            if (animState.autoSunCycle) {
                let nextEl = sunLight.elevation + deltaSec * animState.cycleSpeed;
                if (nextEl > 65) nextEl = -2;
                sunLight.elevation = nextEl;
            }
        });

        renderTestPane(view, skyAtmosphere, sunLight, animState);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createColumnLabel = (redGPUContext, title, worldSize = 66) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<span style="display:inline-block;text-shadow:0 2px 8px rgba(0,0,0,0.88);` +
        `color:rgba(241,245,249,0.92);font-weight:600;">${title}</span>`;
    label.fontSize = 32;
    label.lineHeight = 1.2;
    label.padding = '2px 8px';
    label.worldSize = worldSize;
    label.useBillboard = true;
    return label;
};

const createAerialPerspectiveGrid = (redGPUContext, scene) => {
    const GRID_Z = 40;
    const STEP_Z = 2000;
    const STEP_X = 460;

    const sphereGeo = new RedGPU.Primitive.Sphere(redGPUContext, 10, 32, 32);
    const towerGeo = new RedGPU.Primitive.Box(redGPUContext, 110, 420, 110);

    const colorMat = new RedGPU.Material.ColorMaterial(redGPUContext, '#e07a5f');
    const phongMat = new RedGPU.Material.PhongMaterial(redGPUContext, '#7ea8d6');
    phongMat.specularStrength = 0.9;
    phongMat.shininess = 64;

    const towerMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    towerMat.baseColorFactor = [0.55, 0.58, 0.65, 1.0];
    towerMat.metallicFactor = 0.25;
    towerMat.roughnessFactor = 0.35;

    const spriteTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/logo/logo-512.webp');
    const spriteMat = new RedGPU.Material.BitmapMaterial(redGPUContext, spriteTexture);
    const spriteSheetInfo = new RedGPU.Display.SpriteSheetInfo(redGPUContext, '../../../assets/spriteSheet/spriteSheet.png', 5, 3);

    const COLUMNS = [
        'InstancingMesh',
        'glTF PBR',
        'PhongMaterial',
        'ColorMaterial',
        'Sprite3D',
        'SpriteSheet3D',
        'TextField3D',
        'Line3D',
    ];
    const halfSpan = ((COLUMNS.length - 1) * STEP_X) / 2;
    const colX = (idx) => idx * STEP_X - halfSpan;

    // [KO] 1. 각 열 선두(z = 0) 오브젝트 하단에 RedGPU 실제 타입명 라벨 배치
    // [EN] 1. Place compact RedGPU class-name labels below each front-row (z = 0) object
    COLUMNS.forEach((title, idx) => {
        const label = createColumnLabel(redGPUContext, title, 64);
        label.setPosition(colX(idx), -70, 220);
        scene.addChild(label);
    });

    // [KO] 2. 동일 거리 비교용 가로 기준선(4km 간격) + 좌측 거리 마일스톤
    // [EN] 2. Horizontal distance reference lines (every 4km) + left-side distance milestones
    for (let j = 0; j < GRID_Z; j += 2) {
        const posZ = -j * STEP_Z;
        const bar = new RedGPU.Display.Line3D(redGPUContext, RedGPU.Display.LINE_TYPE.LINEAR, '#94a3b8');
        bar.addPoint(-halfSpan - 220, 0, posZ);
        bar.addPoint(halfSpan + 220, 0, posZ);
        scene.addChild(bar);
    }

    // [KO] 3. InstancingMesh 모놀리스 타워 열 (0번 레인)
    // [EN] 3. InstancingMesh monolith tower lane (column 0)
    const instanceMesh = new RedGPU.Display.InstancingMesh(redGPUContext, GRID_Z, GRID_Z, towerGeo, towerMat);
    scene.addChild(instanceMesh);
    for (let j = 0; j < GRID_Z; j++) {
        const child = instanceMesh.instanceChildren[j];
        child.setPosition(colX(0), 210, -j * STEP_Z);
        child.setScale(1.0);
    }

    // [KO] 4. glTF PBR (DamagedHelmet) 1회 로드 후 clone(true) 복제 (1번 레인)
    // [EN] 4. Load glTF PBR (DamagedHelmet) once and clone(true) across depth (column 1)
    const helmetUrl = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb';
    new RedGPU.GLTFLoader(
        redGPUContext,
        helmetUrl,
        (result) => {
            const baseHelmet = result.resultMesh;
            for (let j = 0; j < GRID_Z; j++) {
                const helmet = j === 0 ? baseHelmet : baseHelmet.clone(true);
                helmet.setPosition(colX(1), 150, -j * STEP_Z);
                helmet.setScale(145);
                helmet.rotationY = 24;
                scene.addChild(helmet);
            }
        },
        (e) => RedGPUExampleHelper.loadingProgressInfoHandler(e)
    );

    // [KO] 5. 나머지 6개 레인 (Phong · Color · Sprite3D · SpriteSheet3D · TextField3D · Line3D)
    // [EN] 5. Populate remaining 6 lanes across distance
    for (let j = 0; j < GRID_Z; j++) {
        const posZ = -j * STEP_Z;

        // 2: PhongMaterial
        const phongMesh = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, phongMat);
        phongMesh.setPosition(colX(2), 140, posZ);
        phongMesh.setScale(12);
        scene.addChild(phongMesh);

        // 3: ColorMaterial
        const colorMesh = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, colorMat);
        colorMesh.setPosition(colX(3), 140, posZ);
        colorMesh.setScale(12);
        scene.addChild(colorMesh);

        // 4: Sprite3D
        const sprite = new RedGPU.Display.Sprite3D(redGPUContext, spriteMat);
        sprite.setPosition(colX(4), 150, posZ);
        sprite.worldSize = 260;
        scene.addChild(sprite);

        // 5: SpriteSheet3D
        const spriteSheet = new RedGPU.Display.SpriteSheet3D(redGPUContext, spriteSheetInfo);
        spriteSheet.setPosition(colX(5), 150, posZ);
        spriteSheet.worldSize = 260;
        scene.addChild(spriteSheet);

        // 6: TextField3D
        const textField = new RedGPU.Display.TextField3D(redGPUContext, `${j * 2}km`);
        textField.setPosition(colX(6), 150, posZ);
        textField.worldSize = 115;
        textField.color = '#f8fafc';
        scene.addChild(textField);

        // 7: Line3D
        const line = new RedGPU.Display.Line3D(redGPUContext, RedGPU.Display.LINE_TYPE.LINEAR, '#38bdf8');
        line.addPoint(0, 0, 0);
        line.addPoint(0, 380, 0);
        line.setPosition(colX(7), 0, posZ);
        scene.addChild(line);
    }
};

const renderTestPane = (targetView, skyAtmosphere, sunLight, animState) => {
    new RedGPUExampleHelper(targetView.redGPUContext, {
        gui: (pane) => {
            const state = {
                useSkyAtmosphere: true,
                skyLuminanceFactor: {
                    r: skyAtmosphere.skyLuminanceFactor.r,
                    g: skyAtmosphere.skyLuminanceFactor.g,
                    b: skyAtmosphere.skyLuminanceFactor.b
                },
                rayleighScattering: {
                    r: skyAtmosphere.rayleighScattering.r,
                    g: skyAtmosphere.rayleighScattering.g,
                    b: skyAtmosphere.rayleighScattering.b
                },
                mieScattering: {
                    r: skyAtmosphere.mieScattering.r,
                    g: skyAtmosphere.mieScattering.g,
                    b: skyAtmosphere.mieScattering.b
                },
                mieAbsorption: {
                    r: skyAtmosphere.mieAbsorption.r,
                    g: skyAtmosphere.mieAbsorption.g,
                    b: skyAtmosphere.mieAbsorption.b
                },
                absorption: {
                    r: skyAtmosphere.absorption.r,
                    g: skyAtmosphere.absorption.g,
                    b: skyAtmosphere.absorption.b
                },
                groundAlbedo: {
                    r: skyAtmosphere.groundAlbedo.r,
                    g: skyAtmosphere.groundAlbedo.g,
                    b: skyAtmosphere.groundAlbedo.b
                }
            };

            pane.addBinding(state, 'useSkyAtmosphere').on('change', (ev) => {
                targetView.skyAtmosphere = ev.value ? skyAtmosphere : null;
            });

            const f_sun = pane.addFolder({title: 'Sun (DirectionalLight)', expanded: true});
            f_sun.addBinding(animState, 'autoSunCycle');
            f_sun.addBinding(animState, 'cycleSpeed', {min: 0.5, max: 15, step: 0.5});
            f_sun.addBinding(sunLight, 'elevation', {min: -90, max: 90, step: 0.01});
            f_sun.addBinding(sunLight, 'azimuth', {min: -360, max: 360, step: 0.1});
            f_sun.addBinding(sunLight, 'lux', {min: 0, max: 200000, step: 100});
            f_sun.addBinding(sunLight, 'intensityMultiplier', {min: 0, max: 10, step: 0.1});

            const f_atmo = pane.addFolder({title: 'SkyAtmosphere', expanded: true});
            f_atmo.addBinding(skyAtmosphere, 'sunSize', {min: 0.01, max: 10, step: 0.01});
            f_atmo.addBinding(skyAtmosphere, 'sunLimbDarkening', {min: 0, max: 10, step: 0.01});
            f_atmo.addBinding(skyAtmosphere, 'multiScatteringFactor', {min: 0, max: 10, step: 0.01});
            f_atmo.addBinding(state, 'skyLuminanceFactor', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.skyLuminanceFactor.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });

            const f_aerial = f_atmo.addFolder({title: 'Aerial Perspective', expanded: true});
            f_aerial.addBinding(skyAtmosphere, 'aerialPerspectiveDistanceScale', {min: 1, max: 1000, step: 1});
            f_aerial.addBinding(skyAtmosphere, 'aerialPerspectiveStartDepth', {min: 0, max: 100, step: 0.1});

            const f_clouds = f_atmo.addFolder({title: 'Clouds', expanded: false});
            f_clouds.addBinding(skyAtmosphere, 'cloudCoverage', {min: 0, max: 1, step: 0.01});
            f_clouds.addBinding(skyAtmosphere, 'cloudDensity', {min: 0, max: 1, step: 0.01});
            f_clouds.addBinding(skyAtmosphere, 'cloudHeight', {min: 0.1, max: 20, step: 0.1});
            f_clouds.addBinding(skyAtmosphere, 'cloudTimeMultiplier', {min: -10000, max: 10000, step: 0.01});

            const f_scattering = f_atmo.addFolder({title: 'Scattering & Planet', expanded: false});

            const f_rayleigh = f_scattering.addFolder({title: 'Rayleigh', expanded: true});
            f_rayleigh.addBinding(state, 'rayleighScattering', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.rayleighScattering.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
            f_rayleigh.addBinding(skyAtmosphere, 'rayleighScatteringScale', {min: 0, max: 0.2, step: 0.0001});
            f_rayleigh.addBinding(skyAtmosphere, 'rayleighExponentialDistribution', {min: 0.1, max: 100, step: 0.1});

            const f_mie = f_scattering.addFolder({title: 'Mie', expanded: true});
            f_mie.addBinding(state, 'mieScattering', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.mieScattering.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
            f_mie.addBinding(skyAtmosphere, 'mieScatteringScale', {min: 0, max: 0.1, step: 0.0001});
            f_mie.addBinding(state, 'mieAbsorption', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.mieAbsorption.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
            f_mie.addBinding(skyAtmosphere, 'mieAbsorptionScale', {min: 0, max: 0.1, step: 0.0001});
            f_mie.addBinding(skyAtmosphere, 'mieAnisotropy', {min: 0, max: 0.999, step: 0.001});
            f_mie.addBinding(skyAtmosphere, 'mieExponentialDistribution', {min: 0.1, max: 100, step: 0.1});

            const f_ozone = f_scattering.addFolder({title: 'Ozone', expanded: true});
            f_ozone.addBinding(state, 'absorption', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.absorption.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
            f_ozone.addBinding(skyAtmosphere, 'absorptionScale', {min: 0, max: 0.1, step: 0.0001});
            f_ozone.addBinding(skyAtmosphere, 'absorptionTipAltitude', {min: 0, max: 100, step: 0.1});
            f_ozone.addBinding(skyAtmosphere, 'absorptionTentWidth', {min: 1, max: 50, step: 0.1});

            const f_planet = f_scattering.addFolder({title: 'Planet', expanded: true});
            f_planet.addBinding(skyAtmosphere, 'groundRadius', {min: 1000, max: 10000, step: 1});
            f_planet.addBinding(skyAtmosphere, 'atmosphereHeight', {min: 1, max: 200, step: 1});
            f_planet.addBinding(state, 'groundAlbedo', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.groundAlbedo.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
        }
    });
};
