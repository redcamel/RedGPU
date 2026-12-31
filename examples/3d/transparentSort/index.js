import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Transparent Sort 예제
 * [EN] Transparent Sort example
 *
 * [KO] 반투명 PBR 글래스·아크릴 객체들이 카메라 거리에 따라 Back-to-Front로 정렬되어 렌더링되는 과정을 시연합니다.
 * [EN] Demonstrates back-to-front distance sorting of translucent PBR glass and acrylic objects relative to the camera.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.tilt = -16;
        controller.distance = 24;
        controller.speedDistance = 0.4;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../assets/hdr/pisa.hdr', 32000);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.65;
        redGPUContext.addView(view);

        const {animatedMeshes, materialPool} = createTranslucentGallery(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.0008;
            for (let i = 0, len = animatedMeshes.length; i < len; i++) {
                const item = animatedMeshes[i];
                const mesh = item.mesh;
                mesh.rotationX += item.rotSpeedX;
                mesh.rotationY += item.rotSpeedY;
                mesh.y = item.baseY + Math.sin(t + item.phase) * 0.6;
            }
        });

        renderTestPane(redGPUContext, materialPool);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createTranslucentGallery = (redGPUContext, scene) => {
    // [KO] 중앙 불투명 메탈릭 코어 (반투명 레이어 투과 기준점)
    // [EN] Central opaque metallic core as visual reference behind translucent layers
    const coreMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    coreMat.baseColorFactor = [0.92, 0.86, 0.72, 1.0];
    coreMat.metallicFactor = 0.92;
    coreMat.roughnessFactor = 0.14;
    const coreMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 2.2, 32, 32),
        coreMat
    );
    scene.addChild(coreMesh);

    const geometries = [
        new RedGPU.Primitive.Box(redGPUContext, 3.2, 3.2, 0.22),
        new RedGPU.Primitive.Sphere(redGPUContext, 1.35, 24, 24),
        new RedGPU.Primitive.Torus(redGPUContext, 1.5, 0.32, 16, 32),
        new RedGPU.Primitive.Box(redGPUContext, 1.9, 1.9, 1.9)
    ];

    const glassPalette = [
        [0.18, 0.78, 0.96, 1.0], // Cyan Glass
        [0.24, 0.48, 0.96, 1.0], // Cobalt Glass
        [0.64, 0.42, 0.96, 1.0], // Violet Glass
        [0.94, 0.34, 0.56, 1.0], // Rose Glass
        [0.96, 0.62, 0.22, 1.0], // Amber Glass
        [0.20, 0.82, 0.62, 1.0]  // Emerald Glass
    ];

    const baseOpacities = [0.42, 0.48, 0.44, 0.46, 0.45, 0.44];

    // [KO] 반투명 PBR 글래스 머티리얼 풀 생성
    // [EN] Create translucent PBR glass material pool
    const materialPool = glassPalette.map((color, idx) => {
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = color;
        material.metallicFactor = 0.15;
        material.roughnessFactor = 0.12;
        material.opacity = baseOpacities[idx];
        material.transparent = true;
        return material;
    });

    const animatedMeshes = [];

    // [KO] 1) 중앙 코어를 감싸는 다층 반투명 아크릴 패널 링 (정렬 겹침 직관 시연)
    // [EN] 1) Multi-layered translucent acrylic panel rings around the core
    const panelGeometry = geometries[0];
    const layerConfigs = [
        {radius: 5.5, count: 8, y: 0},
        {radius: 9.2, count: 12, y: 0.4}
    ];
    layerConfigs.forEach((layer, layerIdx) => {
        for (let i = 0; i < layer.count; i++) {
            const angle = (i / layer.count) * Math.PI * 2 + layerIdx * 0.25;
            const mat = materialPool[(i + layerIdx * 2) % materialPool.length];
            const mesh = new RedGPU.Display.Mesh(redGPUContext, panelGeometry, mat);
            const x = Math.cos(angle) * layer.radius;
            const z = Math.sin(angle) * layer.radius;
            mesh.setPosition(x, layer.y, z);
            mesh.lookAt(0, layer.y, 0);
            scene.addChild(mesh);
            animatedMeshes.push({
                mesh,
                baseY: layer.y,
                phase: i * 0.6 + layerIdx,
                rotSpeedX: 0,
                rotSpeedY: 0.18 * (layerIdx === 0 ? 1 : -1)
            });
        }
    });

    // [KO] 2) 외곽 공간을 채우는 다층 반투명 도형 군집 (깊이 정렬 스트레스 & 입체감)
    // [EN] 2) Outer translucent shape swarm for depth-sorting demonstration
    const count = 160;
    for (let i = 0; i < count; i++) {
        const geometry = geometries[1 + (i % (geometries.length - 1))];
        const material = materialPool[i % materialPool.length];
        const radius = 6.5 + Math.random() * 14.0;
        const theta = Math.random() * Math.PI * 2;
        const baseY = (Math.random() - 0.5) * 10.0;

        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        mesh.setPosition(Math.cos(theta) * radius, baseY, Math.sin(theta) * radius);
        const s = 0.55 + Math.random() * 0.7;
        mesh.setScale(s);
        mesh.rotationX = Math.random() * 360;
        mesh.rotationY = Math.random() * 360;
        mesh.rotationZ = Math.random() * 360;
        scene.addChild(mesh);

        animatedMeshes.push({
            mesh,
            baseY,
            phase: i * 0.35,
            rotSpeedX: 0.25 + (i % 3) * 0.12,
            rotSpeedY: 0.3 + (i % 4) * 0.1
        });
    }

    return {animatedMeshes, materialPool};
};

const renderTestPane = (redGPUContext, materialPool) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const params = {
                transparent: true,
                opacity: 0.45
            };

            pane.addBinding(params, 'transparent').on('change', (ev) => {
                for (let i = 0, len = materialPool.length; i < len; i++) {
                    materialPool[i].transparent = ev.value;
                }
            });

            pane.addBinding(params, 'opacity', {min: 0.1, max: 0.95, step: 0.05}).on('change', (ev) => {
                for (let i = 0, len = materialPool.length; i < len; i++) {
                    materialPool[i].opacity = ev.value;
                }
            });
        }
    });
};
