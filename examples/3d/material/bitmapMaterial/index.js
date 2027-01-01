import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] BitmapMaterial 예제
 * [EN] BitmapMaterial Example
 *
 * [KO] PNG, JPG, WEBP, SVG 4종 이미지 포맷을 BitmapMaterial에 적용하고, 투명도(opacity) 및 알파 컷아웃(cutOff) 제어를 시연합니다.
 * [EN] Demonstrates applying PNG, JPG, WEBP, and SVG textures to BitmapMaterial with opacity and alpha cutout (cutOff) controls.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const formatLabelHTML = (label, value) => (
    `<div style="white-space:nowrap;text-align:center;padding:0 12px;font-size:20px;">` +
    `<span style="color:#cbd5e1;font-weight:400;">${label} </span>` +
    `<span style="color:#ffffff;font-weight:700;">${value}</span>` +
    `</div>`
);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 11.4;
        controller.tilt = -8;
        controller.pan = 0;
        controller.centerX = 0;
        controller.centerY = 0;
        controller.speedDistance = 0.25;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 24000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 10000);
        view.skybox.blur = 0.95;
        redGPUContext.addView(view);

        // [KO] 4종 이미지 포맷(PNG, JPG, WEBP, SVG) 비교 큐브 생성
        // [EN] Create 4 comparison cubes for PNG, JPG, WEBP, and SVG image formats
        const formatSpecs = [
            {label: 'PNG', path: '../../../assets/imageFormat/webgpu.png'},
            {label: 'JPG', path: '../../../assets/imageFormat/webgpu.jpg'},
            {label: 'WEBP', path: '../../../assets/imageFormat/webgpu.webp'},
            {label: 'SVG', path: '../../../assets/imageFormat/webgpu.svg'},
        ];

        const boxGeo = new RedGPU.Primitive.Box(redGPUContext, 1.8, 1.8, 1.8);
        const colGap = 2.85;
        const startX = -((formatSpecs.length - 1) * colGap) / 2;

        const items = formatSpecs.map((spec, idx) => {
            const x = startX + idx * colGap;
            const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, spec.path);
            const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);
            material.transparent = true;
            material.opacity = 1.0;
            material.cutOff = 0.5;

            const mesh = new RedGPU.Display.Mesh(redGPUContext, boxGeo, material);
            mesh.setPosition(x, 0.3, 0);
            mesh.rotationX = 16;
            mesh.rotationY = 24;
            mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
            scene.addChild(mesh);

            const label = new RedGPU.Display.TextField3D(redGPUContext);
            label.text = formatLabelHTML('format', spec.label);
            label.fontSize = 22;
            label.worldSize = 0.3;
            label.setPosition(x, -1.55, 0.1);
            scene.addChild(label);

            return {material, mesh};
        });

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaSec = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            if (deltaSec > 0) {
                const rotStep = 20 * deltaSec;
                for (let i = 0; i < items.length; i++) {
                    items[i].mesh.rotationY += rotStep;
                }
            }
        });

        renderTestPane(redGPUContext, items);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, items) => {
    const state = {
        opacity: 1.0,
        cutOff: 0.5,
    };

    const syncMaterials = () => {
        for (let i = 0; i < items.length; i++) {
            items[i].material.opacity = state.opacity;
            items[i].material.cutOff = state.cutOff;
        }
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(state, 'opacity', {min: 0, max: 1, step: 0.01}).on('change', syncMaterials);
            pane.addBinding(state, 'cutOff', {min: 0, max: 0.99, step: 0.01}).on('change', syncMaterials);

            pane.addButton({title: 'Reset'}).on('click', () => {
                state.opacity = 1.0;
                state.cutOff = 0.5;
                syncMaterials();
                pane.refresh();
            });
        }
    });
};
