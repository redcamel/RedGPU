import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] ToneMapping 4종 비교 예제
 * [EN] ToneMapping 4-Mode Comparison example
 *
 * [KO] 메탈릭 TorusKnot, 원색 유전체 구체, 5단계 HDR 휘도 램프(0.5×~25×), 그림자 바닥을 2×2 멀티뷰로 동시 렌더링해 4종 톤 매핑의 하이라이트 롤오프·채도 보존·암부 대비 차이를 비교합니다.
 * [EN] Renders a metallic TorusKnot, saturated dielectric spheres, a 5-step HDR luminance ramp (0.5×–25×), and a shadowed floor in a 2×2 multi-view to compare highlight roll-off, chroma fidelity, and shadow contrast across all 4 tone mapping modes.
 */

const HDR_RAMP_STRENGTHS = [0.5, 1.5, 4.0, 10.0, 25.0];

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1.15;
        controller.distance = 7.2;
        controller.tilt = -18;
        controller.pan = 16;
        controller.speedDistance = 0.25;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1.2, -1.8, -1.0], '#fff4e6');
        directionalLight.lux = 65000;
        directionalLight.castShadow = true;
        scene.lightManager.addDirectionalLight(directionalLight);

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../assets/hdr/2k/the_sky_is_on_fire_2k.hdr');
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);

        // [KO] 4종 ToneMapping 모드를 2×2 멀티뷰로 배치해 동일 씬과 카메라를 실시간 동기화 비교
        // [EN] Arrange all 4 ToneMapping modes in a 2×2 multi-view sharing the same scene and camera
        const modeConfigs = [
            {mode: RedGPU.ToneMapping.TONE_MAPPING_MODE.KHRONOS_PBR_NEUTRAL, x: '0%', y: '0%'},
            {mode: RedGPU.ToneMapping.TONE_MAPPING_MODE.ACES_FILMIC_HILL, x: '50%', y: '0%'},
            {mode: RedGPU.ToneMapping.TONE_MAPPING_MODE.ACES_FILMIC_NARKOWICZ, x: '0%', y: '50%'},
            {mode: RedGPU.ToneMapping.TONE_MAPPING_MODE.LINEAR, x: '50%', y: '50%'},
        ];

        const views = modeConfigs.map(({mode, x, y}) => {
            const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
            view.ibl = ibl;
            view.skybox = skybox;
            view.toneMappingManager.mode = mode;
            view.setSize('50%', '50%');
            view.setPosition(x, y);
            redGPUContext.addView(view);
            return view;
        });

        const {heroMesh, rampMaterials} = createCalibrationScene(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            heroMesh.rotationY = time * 0.02;
            heroMesh.rotationX = Math.sin(time * 0.0008) * 12;
        });

        renderTestPane(redGPUContext, views, directionalLight, rampMaterials);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

function createCalibrationScene(redGPUContext, scene) {
    // [KO] 어두운 무광 바닥 (그림자 암부 대비 및 필름 토우 확인용)
    // [EN] Dark matte ground plane for shadow contrast and filmic toe inspection
    const groundMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    groundMaterial.baseColorFactor = [0.11, 0.12, 0.14, 1];
    groundMaterial.roughnessFactor = 0.72;
    groundMaterial.metallicFactor = 0.05;

    const ground = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Ground(redGPUContext, 20, 20, 1, 1),
        groundMaterial
    );
    ground.receiveShadow = true;
    scene.addChild(ground);

    // [KO] 중앙 히어로: 고곡률 메탈릭 TorusKnot (강한 스페큘러 하이라이트 및 자체 음영 비교)
    // [EN] Center hero: high-curvature metallic TorusKnot for specular highlight and crevice shading
    const heroMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    heroMaterial.baseColorFactor = [0.95, 0.76, 0.32, 1];
    heroMaterial.metallicFactor = 0.92;
    heroMaterial.roughnessFactor = 0.16;

    const heroMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.TorusKnot(redGPUContext, 0.82, 0.26, 128, 32),
        heroMaterial
    );
    heroMesh.setPosition(0, 1.65, 0);
    heroMesh.castShadow = true;
    heroMesh.receiveShadow = true;
    scene.addChild(heroMesh);

    // [KO] 좌우 원색 유전체 구체 (KHRONOS_PBR_NEUTRAL 원색 보존 vs ACES 시네마 색조 이동 비교)
    // [EN] Flanking saturated dielectric spheres to compare chroma fidelity vs filmic hue shift
    const chromaGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.52, 32, 32);
    const chromaSpecs = [
        {color: [0.95, 0.06, 0.06, 1], x: -2.4, z: -0.35},
        {color: [0.06, 0.9, 0.14, 1], x: 2.4, z: -0.35},
        {color: [0.08, 0.24, 0.98, 1], x: -2.4, z: 0.95},
        {color: [0.95, 0.95, 0.95, 1], x: 2.4, z: 0.95},
    ];

    chromaSpecs.forEach(({color, x, z}) => {
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = color;
        material.metallicFactor = 0.05;
        material.roughnessFactor = 0.22;

        const mesh = new RedGPU.Display.Mesh(redGPUContext, chromaGeometry, material);
        mesh.setPosition(x, 0.54, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.addChild(mesh);
    });

    // [KO] 전면 5단계 HDR 휘도 램프 (0.5× ➔ 25× 하이라이트 롤오프·클리핑 곡선 비교)
    // [EN] Front 5-step HDR luminance ramp (0.5× to 25× highlight roll-off & clipping comparison)
    const rampGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.36, 32, 32);
    const rampMaterials = HDR_RAMP_STRENGTHS.map((strength, index) => {
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = [0.06, 0.06, 0.06, 1];
        material.roughnessFactor = 0.3;
        material.emissiveFactor = [1.0, 0.28, 0.05];
        material.emissiveStrength = strength;

        const mesh = new RedGPU.Display.Mesh(redGPUContext, rampGeometry, material);
        mesh.setPosition((index - 2) * 1.05, 0.4, 2.2);
        mesh.castShadow = true;
        scene.addChild(mesh);
        return material;
    });

    return {heroMesh, rampMaterials};
}

const renderTestPane = (redGPUContext, views, directionalLight, rampMaterials) => {
    new RedGPUExampleHelper(redGPUContext, {
        topBar: {
            toneMapping: false
        },
        gui: (pane) => {
            const toneFolder = pane.addFolder({title: 'ToneMapping (4 Views)', expanded: true});
            const toneConfig = {
                contrast: views[0].toneMappingManager.contrast,
                brightness: views[0].toneMappingManager.brightness,
            };

            toneFolder.addBinding(toneConfig, 'contrast', {min: 0.5, max: 2.0, step: 0.01}).on('change', (ev) => {
                views.forEach((view) => {
                    view.toneMappingManager.contrast = ev.value;
                });
            });

            toneFolder.addBinding(toneConfig, 'brightness', {min: -0.5, max: 0.5, step: 0.01}).on('change', (ev) => {
                views.forEach((view) => {
                    view.toneMappingManager.brightness = ev.value;
                });
            });

            const hdrFolder = pane.addFolder({title: 'HDR Scene', expanded: true});
            const hdrConfig = {
                emissiveStrength: 1.0,
            };

            hdrFolder.addBinding(directionalLight, 'lux', {min: 5000, max: 150000, step: 1000});
            hdrFolder.addBinding(hdrConfig, 'emissiveStrength', {min: 0.2, max: 3.0, step: 0.1}).on('change', (ev) => {
                rampMaterials.forEach((material, index) => {
                    material.emissiveStrength = HDR_RAMP_STRENGTHS[index] * ev.value;
                });
            });
        }
    });
};
