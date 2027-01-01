import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] DirectionalLight 예제 (Lighting Studio)
 * [EN] DirectionalLight Example (Lighting Studio)
 *
 * [KO] 태양광과 같은 평행광인 DirectionalLight의 기본 사용법과 실시간 제어 기능을 시연합니다.
 * [EN] Demonstrates the basic usage and real-time control of DirectionalLight, which acts as a parallel light source like sunlight.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 38;
        controller.tilt = -14;
        controller.centerX = -0.8;
        controller.centerY = 2.6;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 5000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 3500);
        view.skybox.blur = 0.85;
        redGPUContext.addView(view);

        // [KO] 디렉셔널 라이트 및 스튜디오 환경 구성
        // [EN] Configure DirectionalLight and studio environment
        const light = createDirectionalLight(scene);
        createStudioEnvironment(redGPUContext, scene);
        createMaterialStudio(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, light, ibl);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createDirectionalLight = (scene) => {
    const direction = [-1, -1, -1];
    const light = new RedGPU.Light.DirectionalLight(direction, '#ffffff');
    light.enableDebugger = true;
    scene.lightManager.addDirectionalLight(light);
    return light;
};

const createStudioEnvironment = (redGPUContext, scene) => {
    const studioMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    studioMaterial.baseColorFactor = [0.22, 0.24, 0.28, 1.0];
    studioMaterial.roughnessFactor = 0.85;
    studioMaterial.metallicFactor = 0.05;

    const floorGeo = new RedGPU.Primitive.Plane(redGPUContext, 600, 600);
    const floor = new RedGPU.Display.Mesh(redGPUContext, floorGeo, studioMaterial);
    floor.rotationX = -90;
    floor.y = -4.5;
    floor.receiveShadow = true;
    scene.addChild(floor);
};

const createRowLabel = (redGPUContext, prefix, title) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<span style="display:inline-block;text-shadow:0 2px 10px rgba(0,0,0,0.6);">` +
        `<span style="color:rgba(255,255,255,0.58);font-weight:500;">${prefix}</span> ` +
        `<span style="color:#ffffff;font-weight:700;">${title}</span>` +
        `</span>`;
    label.fontSize = 48;
    label.lineHeight = 1.2;
    label.padding = '6px 18px';
    label.worldSize = 1.3;
    label.useBillboard = true;
    return label;
};

const createMaterialStudio = (redGPUContext, scene) => {
    // [KO] 동일 평행광 아래 PBR(Metallic/Dielectric)과 Phong(Shininess) 반응을 3행×5열로 비교
    // [EN] Compare PBR (Metallic/Dielectric) and Phong (Shininess) response in a 3x5 grid under the same DirectionalLight
    const geometry = new RedGPU.Primitive.Sphere(redGPUContext, 1.9, 32, 32, 32);
    const cols = 5;
    const spacingX = 5.6;
    const startX = -((cols - 1) * spacingX) / 2;
    const offsetX = -0.6;

    const rowDefs = [
        {y: 6.9, prefix: 'PBR', title: 'Metallic', type: 'pbr-metal'},
        {y: 2.2, prefix: 'PBR', title: 'Dielectric', type: 'pbr-dielectric'},
        {y: -2.5, prefix: 'Phong', title: 'Shininess', type: 'phong'},
    ];
    const shininessSteps = [256, 64, 32, 12, 4];

    rowDefs.forEach(({y, prefix, title, type}) => {
        const label = createRowLabel(redGPUContext, prefix, title);
        label.setPosition(startX + offsetX - 6.2, y, 0.5);
        scene.addChild(label);

        for (let col = 0; col < cols; col++) {
            let material;
            if (type === 'phong') {
                material = new RedGPU.Material.PhongMaterial(redGPUContext, '#d13d38');
                material.shininess = shininessSteps[col];
            } else {
                const isMetal = type === 'pbr-metal';
                material = new RedGPU.Material.PBRMaterial(redGPUContext);
                material.baseColorFactor = isMetal ? [0.92, 0.93, 0.95, 1.0] : [0.82, 0.24, 0.22, 1.0];
                material.metallicFactor = isMetal ? 1.0 : 0.0;
                material.roughnessFactor = col / (cols - 1);
            }

            const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
            mesh.setPosition(startX + offsetX + col * spacingX, y, 0);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            scene.addChild(mesh);
        }
    });
};

const renderTestPane = (redGPUContext, light, ibl) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const lightConfig = {
                color: {r: light.color.r, g: light.color.g, b: light.color.b}
            };

            const lightFolder = pane.addFolder({title: 'DirectionalLight Control', expanded: true});

            lightFolder.addBinding(lightConfig, 'color', {picker: 'inline', view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                light.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });

            lightFolder.addBinding(light, 'lux', {min: 0, max: 200000, step: 100});
            lightFolder.addBinding(light, 'enableDebugger');

            const iblFolder = pane.addFolder({title: 'IBL', expanded: true});
            iblFolder.addBinding(ibl, 'luminance', {min: 0, max: 30000, step: 500});

            const sphericalFolder = lightFolder.addFolder({title: 'Spherical Direction (Sun)', expanded: true});
            sphericalFolder.addBinding(light, 'elevation', {
                min: -90,
                max: 90,
                step: 0.1
            }).on('change', () => pane.refresh());
            sphericalFolder.addBinding(light, 'azimuth', {
                min: -180,
                max: 180,
                step: 0.1
            }).on('change', () => pane.refresh());

            const dirFolder = lightFolder.addFolder({title: 'Cartesian Direction', expanded: true});
            dirFolder.addBinding(light, 'directionX', {min: -1, max: 1, step: 0.01}).on('change', () => pane.refresh());
            dirFolder.addBinding(light, 'directionY', {min: -1, max: 1, step: 0.01}).on('change', () => pane.refresh());
            dirFolder.addBinding(light, 'directionZ', {min: -1, max: 1, step: 0.01}).on('change', () => pane.refresh());
        }
    });
};
