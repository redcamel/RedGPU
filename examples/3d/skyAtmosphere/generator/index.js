import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] SkyAtmosphere LUT Visualizer 예제
 * [EN] SkyAtmosphere LUT Visualizer example
 *
 * [KO] SkyAtmosphere 시스템이 GPU에서 실시간 생성하는 Transmittance · Multi-Scattering · Sky-View LUT 및 IBL(Irradiance/Reflection) 전개 맵과 PBR 구체 반사/확산 결과를 실시간으로 시각화합니다.
 * [EN] Visualizes real-time GPU-generated SkyAtmosphere LUTs (Transmittance, Multi-Scattering, Sky-View, and IBL Irradiance/Reflection unwrap) alongside live PBR specular/diffuse spheres.
 */

const TIME_PRESETS = {
    'Dawn': {elevation: 3.5, azimuth: -78},
    'Morning': {elevation: 22.0, azimuth: -65},
    'Noon': {elevation: 62.0, azimuth: -45},
    'Golden Hour': {elevation: 18.0, azimuth: -52},
    'Sunset': {elevation: 2.5, azimuth: -88},
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 9.2;
        controller.tilt = -2;
        controller.pan = 0;
        controller.centerY = 0.2;
        controller.speedDistance = 0.35;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        // [KO] 골든아워 태양 광원 및 SkyAtmosphere 초기화
        // [EN] Initialize golden-hour sun light and SkyAtmosphere
        const initialPreset = TIME_PRESETS['Golden Hour'];
        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.elevation = initialPreset.elevation;
        directionalLight.azimuth = initialPreset.azimuth;
        scene.lightManager.addDirectionalLight(directionalLight);

        const skyAtmosphere = new RedGPU.Display.SkyAtmosphere(redGPUContext);
        skyAtmosphere.cloudCoverage = 0.48;
        skyAtmosphere.cloudDensity = 0.55;
        view.skyAtmosphere = skyAtmosphere;

        const state = {
            timePreset: 'Golden Hour',
            autoSunCycle: false,
            cycleSpeed: 4.0,
        };

        // [KO] 1. 1행: 대기 물리 LUT 3종 (Transmittance · Multi-Scattering · Sky-View, 실제 종횡비 반영)
        // [EN] 1. Row 1: 3 atmospheric LUTs (Transmittance, Multi-Scattering, Sky-View) preserving true aspect ratios
        const bezelMat = createPBRMaterial(redGPUContext, [0.05, 0.06, 0.08, 1.0], 0.65, 0.35);

        const transmittanceMat = new RedGPU.Material.BitmapMaterial(redGPUContext, skyAtmosphere.transmittanceLUT);
        const multiScatMat = createPhysicalLutMaterial(redGPUContext, 'MultiScatLutView', skyAtmosphere.multiScatteringLUT);
        const skyViewMat = createPhysicalLutMaterial(redGPUContext, 'SkyViewLutView', skyAtmosphere.skyViewLUT);
        const reflectionUnwrapMat = createIblUnwrapMaterial(redGPUContext, 'SkyAtmosphereReflectionUnwrap', 0, 0.0);
        const irradianceUnwrapMat = createIblUnwrapMaterial(redGPUContext, 'SkyAtmosphereIrradianceUnwrap', 1, 3.0);

        const getTextureMeta = (texture, overrideAspect = null) => {
            const gpuTex = texture?.gpuTexture;
            if (!gpuTex) return {label: 'LUT', aspect: overrideAspect || 1};
            return {
                label: `${gpuTex.width}×${gpuTex.height}`,
                aspect: overrideAspect || (gpuTex.width / gpuTex.height),
            };
        };

        const bezelPad = 0.1;
        const addPanelRow = (configs, rowY, rowHeight, gap) => {
            const widths = configs.map((cfg) => rowHeight * cfg.meta.aspect);
            const totalW = widths.reduce((sum, w) => sum + w, 0) + gap * (configs.length - 1);
            let cursorX = -totalW * 0.5;
            configs.forEach((cfg, idx) => {
                const w = widths[idx];
                const centerX = cursorX + w * 0.5;
                cursorX += w + gap;

                const bezel = new RedGPU.Display.Mesh(
                    redGPUContext,
                    new RedGPU.Primitive.Box(redGPUContext, w + bezelPad, rowHeight + bezelPad, 0.06),
                    bezelMat
                );
                bezel.setPosition(centerX, rowY, -0.04);
                scene.addChild(bezel);

                const panel = new RedGPU.Display.Mesh(
                    redGPUContext,
                    new RedGPU.Primitive.Plane(redGPUContext, w, rowHeight),
                    cfg.mat
                );
                panel.setPosition(centerX, rowY, 0.0);
                panel.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
                scene.addChild(panel);

                const label = createStageLabel(redGPUContext, cfg.meta.label, cfg.title, 0.21);
                label.setPosition(centerX, rowY + rowHeight * 0.5 + 0.3, 0.0);
                scene.addChild(label);
            });
        };

        addPanelRow(
            [
                {
                    meta: getTextureMeta(skyAtmosphere.transmittanceLUT),
                    mat: transmittanceMat,
                    title: 'Transmittance LUT'
                },
                {meta: getTextureMeta(skyAtmosphere.multiScatteringLUT), mat: multiScatMat, title: 'Multi-Scattering'},
                {meta: getTextureMeta(skyAtmosphere.skyViewLUT), mat: skyViewMat, title: 'Sky-View LUT'},
            ],
            2.42,
            0.96,
            0.38
        );

        // [KO] 2. 2행: 실시간 IBL 큐브맵 전개 2종 (Prefiltered Reflection vs Irradiance 동시 비교)
        // [EN] 2. Row 2: Dual live IBL cubemap unwrap panels (Prefiltered Reflection vs Irradiance side by side)
        addPanelRow(
            [
                {
                    meta: getTextureMeta(skyAtmosphere.skyLightLUTTextureArray, 2.0),
                    mat: reflectionUnwrapMat,
                    title: 'Prefiltered IBL (Layer 0)'
                },
                {
                    meta: getTextureMeta(skyAtmosphere.skyLightLUTTextureArray, 2.0),
                    mat: irradianceUnwrapMat,
                    title: 'Irradiance IBL (Layer 1)'
                },
            ],
            0.78,
            1.1,
            0.6
        );

        // [KO] 2. 하단 PBR IBL 검증 행: 다크 스톤 받침대 + Specular(0.04) · Satin(0.32) · Diffuse(1.0) 3구체
        // [EN] 2. Bottom PBR IBL verification row: dark stone pedestal + Specular (0.04), Satin (0.32), and Diffuse (1.0) spheres
        const pedestalMat = createPBRMaterial(redGPUContext, [0.11, 0.13, 0.17, 1.0], 0.2, 0.55);
        const trimMat = createPBRMaterial(redGPUContext, [0.72, 0.62, 0.44, 1.0], 0.85, 0.25);

        const pedestal = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 7.6, 0.22, 1.9),
            pedestalMat
        );
        pedestal.setPosition(0, -1.92, 0);
        scene.addChild(pedestal);

        const pedestalTrim = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 7.64, 0.035, 1.94),
            trimMat
        );
        pedestalTrim.setPosition(0, -1.8, 0);
        scene.addChild(pedestalTrim);

        const sphereGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.72, 40, 40, 40);
        const sphereConfigs = [
            {
                x: -2.4,
                color: [0.95, 0.96, 0.98, 1.0],
                metallic: 1.0,
                roughness: 0.04,
                title: 'Specular (R 0.04)',
                sub: 'Layer 0 · Prefiltered'
            },
            {
                x: 0.0,
                color: [0.98, 0.8, 0.42, 1.0],
                metallic: 1.0,
                roughness: 0.32,
                title: 'Satin Gold (R 0.32)',
                sub: 'Layer 0 · Prefiltered'
            },
            {
                x: 2.4,
                color: [0.92, 0.92, 0.92, 1.0],
                metallic: 0.0,
                roughness: 1.0,
                title: 'Diffuse (R 1.00)',
                sub: 'Layer 1 · Irradiance'
            },
        ];

        sphereConfigs.forEach((cfg) => {
            const mat = createPBRMaterial(redGPUContext, cfg.color, cfg.metallic, cfg.roughness);
            const sphere = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, mat);
            sphere.setPosition(cfg.x, -1.06, 0.0);
            scene.addChild(sphere);

            const label = createSphereLabel(redGPUContext, cfg.title, cfg.sub);
            label.setPosition(cfg.x, -2.55, 0.65);
            scene.addChild(label);
        });

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (lastTime === 0) lastTime = time;
            const deltaSec = Math.min((time - lastTime) * 0.001, 0.1);
            lastTime = time;

            if (state.autoSunCycle) {
                let nextEl = directionalLight.elevation + deltaSec * state.cycleSpeed;
                if (nextEl > 68) nextEl = -2;
                directionalLight.elevation = nextEl;
            }
        });

        renderTestPane(redGPUContext, state, directionalLight);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createPBRMaterial = (redGPUContext, baseColor, metallic, roughness) => {
    const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
    mat.baseColorFactor = baseColor;
    mat.metallicFactor = metallic;
    mat.roughnessFactor = roughness;
    return mat;
};

const createPhysicalLutMaterial = (redGPUContext, label, texture) => {
    return new RedGPU.Material.ShaderMaterial(redGPUContext, {
        label,
        textures: {uLut: texture},
        fragmentBody: `
            let scale = 3.14159265359 * systemUniforms.skyAtmosphere.sunIntensity * systemUniforms.preExposure;
            let color = textureSample(uLut, uLutSampler, inputData.uv).rgb * scale;
            return vec4<f32>(color, 1.0);
        `,
    });
};

const createIblUnwrapMaterial = (redGPUContext, label, layerIndex, mipLevel) => {
    return new RedGPU.Material.ShaderMaterial(redGPUContext, {
        label,
        fragmentBody: `
            let theta = (inputData.uv.x - 0.5) * 6.28318530718;
            let phi = inputData.uv.y * 3.14159265359;
            let sinPhi = sin(phi);
            let dir = vec3<f32>(sinPhi * cos(theta), cos(phi), sinPhi * sin(theta));
            let scale = systemUniforms.skyAtmosphere.sunIntensity * systemUniforms.preExposure;
            let color = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, atmosphereSampler, dir, ${layerIndex}, ${mipLevel.toFixed(1)}).rgb * scale;
            return vec4<f32>(color, 1.0);
        `,
    });
};

const createStageLabel = (redGPUContext, prefix, title, worldSize) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<span style="display:inline-block;text-shadow:0 2px 10px rgba(0,0,0,0.88);">` +
        `<span style="color:rgba(226,232,240,0.74);font-weight:500;">${prefix}</span> ` +
        `<span style="color:#ffffff;font-weight:700;">${title}</span>` +
        `</span>`;
    label.fontSize = 34;
    label.lineHeight = 1.2;
    label.padding = '3px 10px';
    label.worldSize = worldSize;
    label.useBillboard = true;
    return label;
};

const createSphereLabel = (redGPUContext, title, sub) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<div style="text-align:center;text-shadow:0 2px 10px rgba(0,0,0,0.88);">` +
        `<div style="color:#ffffff;font-weight:700;font-size:32px;">${title}</div>` +
        `<div style="color:rgba(226,232,240,0.78);font-weight:500;font-size:24px;margin-top:2px;">${sub}</div>` +
        `</div>`;
    label.fontSize = 32;
    label.lineHeight = 1.25;
    label.padding = '4px 12px';
    label.worldSize = 0.44;
    label.useBillboard = true;
    return label;
};

const renderTestPane = (redGPUContext, state, sunLight) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const sunFolder = pane.addFolder({title: 'Sun & Time of Day', expanded: true});
            const presetOptions = {};
            Object.keys(TIME_PRESETS).forEach((key) => {
                presetOptions[key] = key;
            });
            sunFolder.addBinding(state, 'timePreset', {options: presetOptions}).on('change', (ev) => {
                const preset = TIME_PRESETS[ev.value];
                if (!preset) return;
                sunLight.elevation = preset.elevation;
                sunLight.azimuth = preset.azimuth;
                pane.refresh();
            });
            sunFolder.addBinding(sunLight, 'elevation', {min: -5, max: 85, step: 0.1});
            sunFolder.addBinding(sunLight, 'azimuth', {min: -180, max: 180, step: 0.5});
            sunFolder.addBinding(state, 'autoSunCycle');
            sunFolder.addBinding(state, 'cycleSpeed', {min: 0.5, max: 15, step: 0.5});
        }
    });
};
