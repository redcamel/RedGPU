import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] ColorMaterial 예제
 * [EN] ColorMaterial Example
 *
 * [KO] ColorMaterial의 단색 렌더링, 다양한 색상 설정 메서드(RGB, HEX, RGB 문자열) 및 투명도 제어를 3종 입체 실루엣과 실시간 색상 표기로 시연합니다.
 * [EN] Demonstrates ColorMaterial solid shading, color setter methods (RGB, HEX, RGB string), and opacity control across 3 rotating silhouettes with a live color readout.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const DEFAULT_HEX = '#f43f5e';
const DEFAULT_OPACITY = 1.0;

const formatColorReadout = (r, g, b, opacity) => {
    const toHex = (n) => Math.round(n).toString(16).padStart(2, '0').toUpperCase();
    const hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    return (
        `<div style="white-space:nowrap;text-align:center;padding:0 16px;font-size:20px;">` +
        `<span style="color:#9ca3af;font-weight:400;">hex </span><span style="color:#ffffff;font-weight:700;">${hex}</span>` +
        `<span style="color:#6b7280;">  ·  </span>` +
        `<span style="color:#9ca3af;font-weight:400;">rgb </span><span style="color:#ffffff;font-weight:700;">${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}</span>` +
        `<span style="color:#6b7280;">  ·  </span>` +
        `<span style="color:#9ca3af;font-weight:400;">opacity </span><span style="color:#ffffff;font-weight:700;">${opacity.toFixed(2)}</span>` +
        `</div>`
    );
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 10.6;
        controller.tilt = -8;
        controller.pan = 0;
        controller.centerX = 0;
        controller.centerY = 0;
        controller.speedDistance = 0.25;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 24000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 3200);
        view.skybox.blur = 0.92;
        redGPUContext.addView(view);

        // [KO] 단일 ColorMaterial을 공유하는 3종 입체 실루엣 메시 생성 (Unlit에서도 3D 형태가 돋보이도록 회전)
        // [EN] Create 3 distinct silhouette meshes sharing one ColorMaterial for clear 3D readability without lighting
        const material = new RedGPU.Material.ColorMaterial(redGPUContext, DEFAULT_HEX);
        material.transparent = true;
        material.opacity = DEFAULT_OPACITY;

        const meshSpecs = [
            {
                geo: new RedGPU.Primitive.RoundedBox(redGPUContext, 1.65, 1.65, 1.65, 0.26, 6),
                x: -3.35,
                rotX: 25,
                rotY: 32
            },
            {geo: new RedGPU.Primitive.TorusKnot(redGPUContext, 0.98, 0.3, 128, 32), x: 0, rotX: 10, rotY: 0},
            {geo: new RedGPU.Primitive.Torus(redGPUContext, 0.95, 0.32, 32, 48), x: 3.35, rotX: 52, rotY: -20},
        ];

        const meshes = meshSpecs.map(({geo, x, rotX, rotY}) => {
            const mesh = new RedGPU.Display.Mesh(redGPUContext, geo, material);
            mesh.setPosition(x, 0.35, 0);
            mesh.rotationX = rotX;
            mesh.rotationY = rotY;
            scene.addChild(mesh);
            return mesh;
        });

        // [KO] 현재 적용된 HEX / RGB / opacity 값을 실시간 표시하는 미니멀 3D 텍스트
        // [EN] Minimal 3D readout showing current HEX, RGB, and opacity values
        const readoutLabel = new RedGPU.Display.TextField3D(redGPUContext);
        readoutLabel.text = formatColorReadout(material.color.r, material.color.g, material.color.b, material.opacity);
        readoutLabel.fontSize = 22;
        readoutLabel.worldSize = 0.32;
        readoutLabel.setPosition(0, -1.95, 0.1);
        scene.addChild(readoutLabel);

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaSec = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            if (deltaSec > 0) {
                const rotStep = 22 * deltaSec;
                for (let i = 0; i < meshes.length; i++) {
                    meshes[i].rotationY += rotStep;
                    meshes[i].rotationX += rotStep * 0.35;
                }
            }
        });

        renderTestPane(redGPUContext, material, readoutLabel);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, material, readoutLabel) => {
    let lastLabelUpdate = 0;

    const updateReadout = (force = false) => {
        const now = performance.now();
        if (force || now - lastLabelUpdate >= 60) {
            const nextText = formatColorReadout(
                material.color.r,
                material.color.g,
                material.color.b,
                material.opacity
            );
            if (readoutLabel.text !== nextText) {
                readoutLabel.text = nextText;
            }
            lastLabelUpdate = now;
        }
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const params = {
                color: {r: material.color.r, g: material.color.g, b: material.color.b},
            };

            let isSyncing = false;
            const syncUI = (forceLabel = false) => {
                isSyncing = true;
                params.color.r = material.color.r;
                params.color.g = material.color.g;
                params.color.b = material.color.b;
                pane.refresh();
                isSyncing = false;
                updateReadout(forceLabel);
            };

            pane.addBinding(params, 'color', {
                picker: 'inline',
                view: 'color',
                expanded: true,
            }).on('change', (ev) => {
                if (isSyncing) return;
                const {r, g, b} = ev.value;
                material.color.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
                syncUI(ev.last);
            });

            ['r', 'g', 'b'].forEach((key) => {
                pane.addBinding(material.color, key, {min: 0, max: 255, step: 1}).on('change', (ev) => {
                    if (isSyncing) return;
                    syncUI(ev.last);
                });
            });

            pane.addBinding(material, 'opacity', {min: 0, max: 1, step: 0.01}).on('change', (ev) => {
                updateReadout(ev.last);
            });

            const buttonFolder = pane.addFolder({title: 'Color Methods', expanded: true});
            buttonFolder.addButton({title: 'setColorByRGB(0, 128, 255)'}).on('click', () => {
                material.color.setColorByRGB(0, 128, 255);
                syncUI(true);
            });
            buttonFolder.addButton({title: 'setColorByHEX("#a855f7")'}).on('click', () => {
                material.color.setColorByHEX('#a855f7');
                syncUI(true);
            });
            buttonFolder.addButton({title: 'setColorByRGBString("rgb(34, 197, 94)")'}).on('click', () => {
                material.color.setColorByRGBString('rgb(34, 197, 94)');
                syncUI(true);
            });

            pane.addButton({title: 'Reset'}).on('click', () => {
                material.color.setColorByHEX(DEFAULT_HEX);
                material.opacity = DEFAULT_OPACITY;
                syncUI(true);
            });
        }
    });
};
