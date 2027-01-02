import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] BRDF LUT 테스트 예제
 * [EN] BRDF LUT Test Example
 *
 * [KO] GPU에서 실시간 1회 베이킹되는 128×128 rg16float BRDF LUT(RG 결합 · R Scale · G Bias)와 실제 IBL 스페큘러 반사(Roughness 스윕)를 함께 시각화합니다.
 * [EN] Visualizes the runtime GPU-baked 128×128 rg16float BRDF LUT (RG combined, R Scale, G Bias) alongside live IBL specular reflections across a roughness sweep.
 */

const HDR_PRESETS = {
    'Pisa Courtyard': {
        url: '../../../../assets/hdr/pisa.hdr',
        luminance: 25000,
    },
    'The Sky Is On Fire (1K)': {
        url: '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr',
        luminance: 30000,
    },
    'Cowboy Town Saloon (1K)': {
        url: '../../../../assets/hdr/cowboy_town_saloon_1k.hdr',
        luminance: 400,
    },
    'Cannon Exterior': {
        url: '../../../../assets/hdr/Cannon_Exterior.hdr',
        luminance: 35000,
    },
};

const MATERIAL_PRESETS = {
    'Silver': [0.92, 0.93, 0.96, 1.0],
    'Gold': [1.0, 0.78, 0.34, 1.0],
    'Copper': [0.95, 0.56, 0.42, 1.0],
    'White Ceramic': [0.92, 0.92, 0.92, 1.0],
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 6.8;
        controller.tilt = -6;
        controller.pan = 0;
        controller.centerY = -0.15;
        controller.speedDistance = 0.25;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {
            hdr: 'Pisa Courtyard',
            materialPreset: 'Gold',
            metallic: 1.0,
            showGrid: true,
        };

        // [KO] 1. GPU 실시간 생성 BRDF LUT 텍스처 (128×128 rg16float, 2048 GGX 샘플)
        // [EN] 1. Runtime GPU-baked BRDF LUT texture (128×128 rg16float, 2048 GGX samples)
        const brdfLutTexture = new RedGPU.Resource.CoreIBL.BRDFLUTTexture(redGPUContext);

        // [KO] 2. 상단 행: RG 결합 · R(F0 Scale) · G(F0 Bias) 3채널 계측 패널
        // [EN] 2. Top row: 3-channel inspection panels (RG Combined, R: F0 Scale, G: F0 Bias)
        const panelGeo = new RedGPU.Primitive.Plane(redGPUContext, 1.85, 1.85);
        const bezelGeo = new RedGPU.Primitive.Box(redGPUContext, 1.97, 1.97, 0.06);
        const bezelMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        bezelMat.baseColorFactor = [0.04, 0.05, 0.07, 1.0];
        bezelMat.metallicFactor = 0.65;
        bezelMat.roughnessFactor = 0.35;

        const lutChannels = [
            {x: -2.35, mode: 0, prefix: 'LUT', title: 'RG Combined'},
            {x: 0.0, mode: 1, prefix: 'R', title: 'F0 Scale (A)'},
            {x: 2.35, mode: 2, prefix: 'G', title: 'F0 Bias (B)'},
        ];

        const lutMaterials = [];
        const panelY = 0.92;

        lutChannels.forEach((cfg) => {
            const bezel = new RedGPU.Display.Mesh(redGPUContext, bezelGeo, bezelMat);
            bezel.setPosition(cfg.x, panelY, -0.04);
            scene.addChild(bezel);

            const lutMat = createBrdfChannelMaterial(redGPUContext, brdfLutTexture, cfg.mode);
            lutMaterials.push(lutMat);

            const panel = new RedGPU.Display.Mesh(redGPUContext, panelGeo, lutMat);
            panel.setPosition(cfg.x, panelY, 0.0);
            panel.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
            scene.addChild(panel);

            const header = createLabel(redGPUContext, cfg.prefix, cfg.title, 0.28);
            header.setPosition(cfg.x, panelY + 1.18, 0.0);
            scene.addChild(header);
        });

        const axisXLabel = createSubLabel(redGPUContext, 'X: N·V (0 → 1)   ·   Y: Roughness (0 Top → 1 Bottom)   ·   128×128 rg16float (2,048 GGX)');
        axisXLabel.setPosition(0.0, panelY - 1.15, 0.0);
        scene.addChild(axisXLabel);

        // [KO] 3. 하단 행: 실제 IBL Specular 적용 PBR Roughness 스윕 구체 5종
        // [EN] 3. Bottom row: 5 PBR spheres demonstrating live IBL specular response across roughness
        const sphereGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.48, 32, 32, 32);
        const roughnessValues = [0.05, 0.25, 0.5, 0.75, 1.0];
        const sphereMaterials = [];
        const sphereY = -1.35;

        roughnessValues.forEach((roughness, idx) => {
            const x = (idx - 2) * 1.42;
            const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
            mat.baseColorFactor = [...MATERIAL_PRESETS[state.materialPreset]];
            mat.metallicFactor = state.metallic;
            mat.roughnessFactor = roughness;
            sphereMaterials.push(mat);

            const sphere = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, mat);
            sphere.setPosition(x, sphereY, 0.0);
            scene.addChild(sphere);

            const label = createLabel(redGPUContext, 'Roughness', roughness.toFixed(2), 0.22);
            label.setPosition(x, sphereY - 0.74, 0.0);
            scene.addChild(label);
        });

        const iblCache = new Map();
        const loadPreset = (presetName) => {
            const {url, luminance} = HDR_PRESETS[presetName];
            if (!iblCache.has(presetName)) {
                iblCache.set(presetName, new RedGPU.Resource.IBL(redGPUContext, url, luminance));
            }
            const ibl = iblCache.get(presetName);
            view.ibl = ibl;
            if (view.skybox) {
                view.skybox.texture = ibl.environmentTexture;
                view.skybox.luminance = ibl.luminance;
            } else {
                const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
                skybox.blur = 0.88;
                view.skybox = skybox;
            }
        };

        const updateSpheres = () => {
            const baseColor = MATERIAL_PRESETS[state.materialPreset];
            sphereMaterials.forEach((mat) => {
                mat.baseColorFactor = [...baseColor];
                mat.metallicFactor = state.metallic;
            });
        };

        const updateGrid = () => {
            const flag = state.showGrid ? 1.0 : 0.0;
            lutMaterials.forEach((mat) => mat.setUniform('uShowGrid', flag));
        };

        loadPreset(state.hdr);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, state, loadPreset, updateSpheres, updateGrid);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createBrdfChannelMaterial = (redGPUContext, brdfLutTexture, channelMode) => {
    return new RedGPU.Material.ShaderMaterial(redGPUContext, {
        label: `BrdfLutChannel_${channelMode}`,
        textures: {
            uBrdfLut: brdfLutTexture,
        },
        uniforms: {
            uChannelMode: channelMode,
            uShowGrid: 1.0,
        },
        fragmentBody: `
            let uv = inputData.uv;
            let sample = textureSample(uBrdfLut, uBrdfLutSampler, uv).rg;

            var color: vec3<f32>;
            if (uniforms.uChannelMode < 0.5) {
                color = vec3<f32>(sample.r, sample.g, 0.0);
            } else if (uniforms.uChannelMode < 1.5) {
                color = vec3<f32>(sample.r, sample.r * 0.22, sample.r * 0.14);
            } else {
                color = vec3<f32>(sample.g * 0.16, sample.g, sample.g * 0.35);
            }

            if (uniforms.uShowGrid > 0.5) {
                let gridUV = abs(fract(uv * 4.0 - 0.5) - 0.5) / fwidth(uv * 4.0);
                let line = 1.0 - min(min(gridUV.x, gridUV.y), 1.0);
                color = mix(color, vec3<f32>(1.0, 1.0, 1.0), line * 0.22);
            }

            return vec4<f32>(color, 1.0);
        `,
    });
};

const createLabel = (redGPUContext, prefix, title, worldSize) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<span style="display:inline-block;text-shadow:0 2px 10px rgba(0,0,0,0.8);">` +
        `<span style="color:rgba(255,255,255,0.68);font-weight:500;">${prefix}</span> ` +
        `<span style="color:#ffffff;font-weight:700;">${title}</span>` +
        `</span>`;
    label.fontSize = 36;
    label.lineHeight = 1.2;
    label.padding = '4px 10px';
    label.worldSize = worldSize;
    label.useBillboard = true;
    return label;
};

const createSubLabel = (redGPUContext, text) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<span style="display:inline-block;text-shadow:0 2px 10px rgba(0,0,0,0.85);` +
        `color:rgba(226,232,240,0.82);font-weight:500;">${text}</span>`;
    label.fontSize = 28;
    label.lineHeight = 1.2;
    label.padding = '4px 12px';
    label.worldSize = 0.21;
    label.useBillboard = true;
    return label;
};

const renderTestPane = (redGPUContext, state, onPresetChange, onSphereChange, onGridChange) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'BRDF LUT & Specular IBL', expanded: true});

            const hdrOptions = {};
            Object.keys(HDR_PRESETS).forEach((key) => {
                hdrOptions[key] = key;
            });
            folder.addBinding(state, 'hdr', {options: hdrOptions}).on('change', (ev) => {
                onPresetChange(ev.value);
            });

            const materialOptions = {};
            Object.keys(MATERIAL_PRESETS).forEach((key) => {
                materialOptions[key] = key;
            });
            folder.addBinding(state, 'materialPreset', {options: materialOptions}).on('change', () => {
                onSphereChange();
            });

            folder.addBinding(state, 'metallic', {min: 0.0, max: 1.0, step: 0.01}).on('change', () => {
                onSphereChange();
            });

            folder.addBinding(state, 'showGrid').on('change', () => {
                onGridChange();
            });
        }
    });
};
