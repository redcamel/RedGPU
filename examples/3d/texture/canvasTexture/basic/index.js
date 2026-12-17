import * as RedGPU from "../../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] CanvasTexture - 2D 캔버스 실시간 텍스처 예제
 * [EN] CanvasTexture - Live 2D Canvas Texture Example
 *
 * [KO] 2D HTMLCanvasElement에 그린 그래픽을 CanvasTexture.update()로 3D 메쉬에 실시간 반영합니다.
 * [EN] Uploads 2D HTMLCanvasElement graphics onto a 3D mesh in real time via CanvasTexture.update().
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 6;
        controller.tilt = -16;
        controller.pan = 24;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#0c111d');

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        // [KO] 2D 캔버스 생성 및 CanvasTexture로 3D 메쉬에 바인딩
        // [EN] Create a 2D canvas and bind it to a 3D mesh via CanvasTexture
        const sourceCanvas = document.createElement('canvas');
        sourceCanvas.width = 512;
        sourceCanvas.height = 512;
        const ctx2d = sourceCanvas.getContext('2d');

        const state = {
            autoUpdate: true,
            bgColor: '#0f172a',
            accentColor: '#38bdf8',
        };

        const draw2D = (time) => {
            const angle = time * 0.002;
            const cx = 256 + Math.cos(angle) * 110;
            const cy = 270 + Math.sin(angle) * 80;

            ctx2d.fillStyle = state.bgColor;
            ctx2d.fillRect(0, 0, 512, 512);

            ctx2d.strokeStyle = state.accentColor;
            ctx2d.lineWidth = 10;
            ctx2d.strokeRect(16, 16, 480, 480);

            ctx2d.fillStyle = '#f8fafc';
            ctx2d.font = 'bold 34px system-ui, sans-serif';
            ctx2d.textAlign = 'center';
            ctx2d.fillText('RedGPU CanvasTexture', 256, 96, 430);

            ctx2d.fillStyle = state.accentColor;
            ctx2d.beginPath();
            ctx2d.arc(cx, cy, 48, 0, Math.PI * 2);
            ctx2d.fill();

            ctx2d.fillStyle = '#e2e8f0';
            ctx2d.font = 'bold 34px monospace';
            ctx2d.fillText(`TIME: ${(time * 0.001).toFixed(1)}s`, 256, 444);
        };
        draw2D(0);

        const canvasTexture = new RedGPU.Resource.CanvasTexture(redGPUContext, sourceCanvas, {
            useMipmap: true,
        });
        const material = new RedGPU.Material.BitmapMaterial(redGPUContext, canvasTexture);

        const box = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2.4, 2.4, 2.4),
            material
        );
        scene.addChild(box);

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            lastTime = time;
            box.rotationY = time * 0.025;

            if (state.autoUpdate) {
                draw2D(time);
                canvasTexture.update();
            }
        });

        renderTestPane(redGPUContext, state, () => {
            draw2D(lastTime);
            canvasTexture.update();
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, state, redraw) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'CanvasTexture', expanded: true});
            folder.addBinding(state, 'autoUpdate');
            folder.addBinding(state, 'bgColor').on('change', redraw);
            folder.addBinding(state, 'accentColor').on('change', redraw);
            folder.addButton({title: 'Update Once'}).on('click', redraw);
        }
    });
};
