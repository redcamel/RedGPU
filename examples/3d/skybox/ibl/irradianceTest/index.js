import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Irradiance 맵 테스트 예제
 * [EN] Irradiance Map Test Example
 *
 * [KO] 원본 HDR 환경맵으로부터 Irradiance 큐브맵을 생성하고, 2D Equirectangular 전개 이미지·3D 매트 확산 구체·스카이박스로 실시간 검증합니다.
 * [EN] Generates an Irradiance cubemap from a source HDR environment map and visualizes it live as a 2D equirectangular unwrap, a 3D diffuse matte sphere, and a skybox.
 */

const HDR_PRESETS = {
    'Pisa Courtyard': {
        url: '../../../../assets/hdr/pisa.hdr',
        luminance: 25000,
    },
    'The Sky Is On Fire (2K)': {
        url: '../../../../assets/hdr/2k/the_sky_is_on_fire_2k.hdr',
        luminance: 30000,
    },
    'Cowboy Town Saloon (2K)': {
        url: '../../../../assets/hdr/2k/cowboy_town_saloon_2k.hdr',
        luminance: 400,
    },
    'Cannon Exterior': {
        url: '../../../../assets/hdr/Cannon_Exterior.hdr',
        luminance: 35000,
    },
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 7.6;
        controller.tilt = -4;
        controller.pan = 0;
        controller.centerX = -0.8;
        controller.centerY = -0.05;
        controller.speedDistance = 0.2;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {
            hdr: 'Pisa Courtyard',
            skyboxMode: 'irradiance',
        };

        // [KO] 세로 3단계 파이프라인 배치: 상(원본 HDR) ➔ 중(생성 Irradiance 2D) ➔ 하(확산광 매트 구체)
        // [EN] Vertical 3-stage pipeline: Top (Source HDR) -> Middle (Generated Irradiance 2D) -> Bottom (Diffuse IBL sphere)
        const planeGeo = new RedGPU.Primitive.Plane(redGPUContext, 3.0, 1.5);
        const contentX = 0.45;
        const labelX = -2.85;

        const sourcePlane = new RedGPU.Display.Mesh(redGPUContext, planeGeo);
        sourcePlane.setPosition(contentX, 1.72, 0);
        sourcePlane.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
        scene.addChild(sourcePlane);

        const irradiancePlane = new RedGPU.Display.Mesh(
            redGPUContext,
            planeGeo,
            createIrradianceUnwrapMaterial(redGPUContext)
        );
        irradiancePlane.setPosition(contentX, -0.02, 0);
        irradiancePlane.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
        scene.addChild(irradiancePlane);

        const diffuseMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        diffuseMat.baseColorFactor = [0.92, 0.92, 0.92, 1.0];
        diffuseMat.metallicFactor = 0.0;
        diffuseMat.roughnessFactor = 1.0;

        const diffuseSphere = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.74, 32, 32, 32),
            diffuseMat
        );
        diffuseSphere.setPosition(contentX, -1.72, 0);
        scene.addChild(diffuseSphere);

        // [KO] 각 행 좌측 미니멀 라벨 배치
        // [EN] Place minimal stage labels on the left of each row
        const labelSource = createStageLabel(redGPUContext, 'Input', 'Source HDR');
        labelSource.setPosition(labelX, 1.72, 0);
        scene.addChild(labelSource);

        const labelIrradiance = createStageLabel(redGPUContext, 'Generated', 'Irradiance Map');
        labelIrradiance.setPosition(labelX, -0.02, 0);
        scene.addChild(labelIrradiance);

        const labelSphere = createStageLabel(redGPUContext, 'Applied', 'Diffuse IBL');
        labelSphere.setPosition(labelX, -1.72, 0);
        scene.addChild(labelSphere);

        const iblCache = new Map();
        const hdrCache = new Map();

        const applySkybox = () => {
            const ibl = view.ibl;
            if (!ibl) return;
            const targetCube = state.skyboxMode === 'irradiance' ? ibl.irradianceTexture : ibl.environmentTexture;
            if (view.skybox) {
                view.skybox.texture = targetCube;
                view.skybox.luminance = ibl.luminance;
            } else {
                view.skybox = new RedGPU.Display.SkyBox(redGPUContext, targetCube, ibl.luminance);
            }
        };

        const loadPreset = (presetName) => {
            const {url, luminance} = HDR_PRESETS[presetName];

            if (!iblCache.has(presetName)) {
                iblCache.set(presetName, new RedGPU.Resource.IBL(redGPUContext, url, luminance));
            }
            if (!hdrCache.has(presetName)) {
                hdrCache.set(presetName, new RedGPU.Resource.HDRTexture(redGPUContext, url));
            }

            view.ibl = iblCache.get(presetName);
            sourcePlane.material = new RedGPU.Material.BitmapMaterial(redGPUContext, hdrCache.get(presetName));
            applySkybox();
        };

        loadPreset(state.hdr);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, state, loadPreset, applySkybox);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createIrradianceUnwrapMaterial = (redGPUContext) => {
    // [KO] SYSTEM_UNIFORM의 ibl_irradianceTexture를 2D Equirectangular 평면에 실시간 전개하는 ShaderMaterial
    // [EN] ShaderMaterial that unwraps SYSTEM_UNIFORM's ibl_irradianceTexture onto a 2D equirectangular plane
    return new RedGPU.Material.ShaderMaterial(redGPUContext, {
        label: 'IrradianceEquirectUnwrap',
        fragmentBody: `
            let theta = (inputData.uv.x - 0.5) * 6.28318530718;
            let phi = inputData.uv.y * 3.14159265359;
            let sinPhi = sin(phi);
            let dir = vec3<f32>(sinPhi * cos(theta), cos(phi), sinPhi * sin(theta));
            let color = textureSampleLevel(ibl_irradianceTexture, prefilterTextureSampler, dir, 0.0).rgb;
            return vec4<f32>(color, 1.0);
        `,
    });
};

const createStageLabel = (redGPUContext, prefix, title) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<span style="display:inline-block;text-shadow:0 2px 10px rgba(0,0,0,0.75);">` +
        `<span style="color:rgba(255,255,255,0.65);font-weight:500;">${prefix}</span> ` +
        `<span style="color:#ffffff;font-weight:700;">${title}</span>` +
        `</span>`;
    label.fontSize = 40;
    label.lineHeight = 1.2;
    label.padding = '4px 12px';
    label.worldSize = 0.36;
    label.useBillboard = true;
    return label;
};

const renderTestPane = (redGPUContext, state, onPresetChange, onSkyboxModeChange) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Irradiance Test', expanded: true});
            const hdrOptions = {};
            Object.keys(HDR_PRESETS).forEach((key) => {
                hdrOptions[key] = key;
            });
            folder.addBinding(state, 'hdr', {options: hdrOptions}).on('change', (ev) => {
                onPresetChange(ev.value);
            });
            folder.addBinding(state, 'skyboxMode', {
                options: {
                    'Irradiance Map': 'irradiance',
                    'Source Environment': 'environment',
                }
            }).on('change', () => {
                onSkyboxModeChange();
            });
        }
    });
};
