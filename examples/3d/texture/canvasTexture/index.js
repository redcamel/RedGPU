import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] CanvasTexture - 2D 캔버스 실시간 드로잉 예제
 * [EN] CanvasTexture - Live 2D Canvas Drawing Example
 *
 * [KO] 2D HTMLCanvasElement 드로잉과 실시간 그래픽을 CanvasTexture.update()로 3D 메쉬에 즉시 반영합니다.
 * [EN] Uploads live 2D HTMLCanvasElement drawings and telemetry directly onto 3D meshes via CanvasTexture.update().
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 6.5;
        controller.tilt = -16;
        controller.pan = 24;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#0c111d');

        const light = new RedGPU.Light.DirectionalLight([-1, -2, -1]);
        scene.lightManager.addDirectionalLight(light);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        const state = {
            brushColor: '#f97316',
            brushSize: 14,
            liveClock: true,
            dirty: true,
        };

        // [KO] 2D 드로잉 캔버스 생성 및 CanvasTexture로 3D 메쉬에 바인딩
        // [EN] Create 2D drawing canvas and bind it to 3D meshes via CanvasTexture
        const {drawCanvas, resetBase, drawClockOverlay} = createDrawingPad(state);
        const canvasTexture = new RedGPU.Resource.CanvasTexture(redGPUContext, drawCanvas, {
            label: 'InteractiveCanvasTexture',
            useMipmap: true,
        });

        const material = new RedGPU.Material.BitmapMaterial(redGPUContext, canvasTexture);

        const box = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2.4, 2.4, 2.4),
            material
        );
        box.setPosition(0, 1.4, 0);
        scene.addChild(box);

        let lastClockText = '';
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            box.rotationY = time * 0.025;

            if (state.liveClock) {
                const sec = (time * 0.001).toFixed(1);
                if (sec !== lastClockText) {
                    lastClockText = sec;
                    drawClockOverlay(sec);
                    state.dirty = true;
                }
            }

            // [KO] 캔버스 내용이 변경되었을 때만 제자리(In-place) GPU 갱신
            // [EN] Upload to GPU in-place only when the 2D canvas content changes
            if (state.dirty) {
                canvasTexture.update();
                state.dirty = false;
            }
        });

        renderTestPane(redGPUContext, state, resetBase, canvasTexture);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createDrawingPad = (state) => {
    const wrap = document.createElement('div');
    wrap.className = 'draw-pad-wrap';

    const title = document.createElement('div');
    title.className = 'draw-pad-title';
    title.textContent = '2D Canvas (Draw Here)';

    const drawCanvas = document.createElement('canvas');
    drawCanvas.className = 'draw-pad-canvas';
    drawCanvas.width = 512;
    drawCanvas.height = 512;

    wrap.appendChild(title);
    wrap.appendChild(drawCanvas);
    document.body.appendChild(wrap);

    const ctx2d = drawCanvas.getContext('2d');
    const resetBase = () => {
        const grad = ctx2d.createLinearGradient(0, 0, 512, 512);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e293b');
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, 512, 512);

        ctx2d.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx2d.lineWidth = 2;
        for (let i = 64; i < 512; i += 64) {
            ctx2d.beginPath();
            ctx2d.moveTo(i, 0);
            ctx2d.lineTo(i, 512);
            ctx2d.stroke();
            ctx2d.beginPath();
            ctx2d.moveTo(0, i);
            ctx2d.lineTo(512, i);
            ctx2d.stroke();
        }

        ctx2d.strokeStyle = '#38bdf8';
        ctx2d.lineWidth = 8;
        ctx2d.strokeRect(12, 12, 488, 488);

        ctx2d.fillStyle = '#f8fafc';
        ctx2d.font = 'bold 40px system-ui, sans-serif';
        ctx2d.fillText('RedGPU Canvas', 36, 78);
        ctx2d.fillStyle = '#38bdf8';
        ctx2d.font = '24px monospace';
        ctx2d.fillText('In-place Zero-GC Update', 36, 114);
    };
    resetBase();

    let drawing = false;
    let lastX = 0;
    let lastY = 0;

    const getPos = (ev) => {
        const rect = drawCanvas.getBoundingClientRect();
        return {
            x: ((ev.clientX - rect.left) / rect.width) * drawCanvas.width,
            y: ((ev.clientY - rect.top) / rect.height) * drawCanvas.height,
        };
    };

    drawCanvas.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        drawing = true;
        drawCanvas.setPointerCapture(ev.pointerId);
        const pos = getPos(ev);
        lastX = pos.x;
        lastY = pos.y;
    });
    drawCanvas.addEventListener('pointermove', (ev) => {
        if (!drawing) return;
        ev.stopPropagation();
        const pos = getPos(ev);
        ctx2d.strokeStyle = state.brushColor;
        ctx2d.lineWidth = state.brushSize;
        ctx2d.lineCap = 'round';
        ctx2d.beginPath();
        ctx2d.moveTo(lastX, lastY);
        ctx2d.lineTo(pos.x, pos.y);
        ctx2d.stroke();
        lastX = pos.x;
        lastY = pos.y;
        state.dirty = true;
    });
    const endDraw = (ev) => {
        if (!drawing) return;
        ev.stopPropagation();
        drawing = false;
    };
    drawCanvas.addEventListener('pointerup', endDraw);
    drawCanvas.addEventListener('pointercancel', endDraw);

    const drawClockOverlay = (sec) => {
        ctx2d.fillStyle = '#0f172a';
        ctx2d.fillRect(32, 412, 448, 68);
        ctx2d.strokeStyle = '#22d3ee';
        ctx2d.lineWidth = 2;
        ctx2d.strokeRect(32, 412, 448, 68);

        ctx2d.fillStyle = '#22d3ee';
        ctx2d.font = 'bold 30px monospace';
        ctx2d.fillText(`LIVE TIME: ${sec}s`, 54, 456);
    };

    return {drawCanvas, resetBase, drawClockOverlay};
};

const renderTestPane = (redGPUContext, state, resetBase, canvasTexture) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'CanvasTexture', expanded: true});
            folder.addBinding(state, 'liveClock');
            folder.addBinding(state, 'brushColor');
            folder.addBinding(state, 'brushSize', {min: 4, max: 40, step: 1});
            folder.addButton({title: 'Clear Canvas'}).on('click', () => {
                resetBase();
                canvasTexture.update();
            });
        }
    });
};
