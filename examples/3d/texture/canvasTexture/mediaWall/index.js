import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] CanvasTexture - 3D 미디어월 실시간 이퀄라이저 예제
 * [EN] CanvasTexture - 3D Media Wall Live Equalizer Example
 *
 * [KO] 2D 캔버스에 실시간 이퀄라이저와 파형을 그리고 CanvasTexture.update()로 3면 3D 미디어월에 반영합니다.
 * [EN] Draws a live equalizer and waveform on a 2D canvas and updates a 3-panel 3D media wall via CanvasTexture.update().
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 11.5;
        controller.tilt = -12;
        controller.centerY = 1.65;

        redGPUContext.backgroundColor.setColorByHEX('#0b101d');
        const scene = new RedGPU.Display.Scene();

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.direction = [-0.5, -1.0, -0.7];
        directionalLight.intensity = 1.8;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        ibl.intensityMultiplier = 0.35;
        view.ibl = ibl;
        redGPUContext.addView(view);

        // [KO] 다크 스튜디오 무대 바닥
        // [EN] Dark studio stage floor
        const floorMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        floorMat.baseColorFactor = [0.06, 0.08, 0.12, 1.0];
        floorMat.metallicFactor = 0.25;
        floorMat.roughnessFactor = 0.45;
        const floor = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Ground(redGPUContext, 32, 32),
            floorMat
        );
        scene.addChild(floor);

        // [KO] 2D 캔버스 생성 및 CanvasTexture로 3면 3D 미디어월에 바인딩
        // [EN] Create a 2D canvas and bind it to a 3-panel 3D media wall via CanvasTexture
        const {srcCanvas, drawFrame} = createEqualizerCanvas();
        const canvasTexture = new RedGPU.Resource.CanvasTexture(redGPUContext, srcCanvas, {
            useMipmap: true,
        });

        const screenMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, canvasTexture);
        const bezelMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        bezelMaterial.baseColorFactor = [0.14, 0.17, 0.23, 1.0];
        bezelMaterial.metallicFactor = 0.85;
        bezelMaterial.roughnessFactor = 0.28;

        const panels = [
            {x: 0, z: 0, rotY: 0, w: 4.8, h: 2.7},
            {x: -4.6, z: 1.0, rotY: 26, w: 3.6, h: 2.025},
            {x: 4.6, z: 1.0, rotY: -26, w: 3.6, h: 2.025},
        ];

        panels.forEach(({x, z, rotY, w, h}) => {
            const group = new RedGPU.Display.Group3D(redGPUContext);
            group.setPosition(x, h * 0.5 + 0.35, z);
            group.rotationY = rotY;
            scene.addChild(group);

            const bezel = new RedGPU.Display.Mesh(
                redGPUContext,
                new RedGPU.Primitive.Box(redGPUContext, w + 0.26, h + 0.26, 0.18),
                bezelMaterial
            );
            group.addChild(bezel);

            const screen = new RedGPU.Display.Mesh(
                redGPUContext,
                new RedGPU.Primitive.Plane(redGPUContext, w, h),
                screenMaterial
            );
            screen.z = 0.1;
            group.addChild(screen);
        });

        const state = {
            autoUpdate: true,
            speed: 1.0,
        };

        let prevTime = 0;
        let elapsed = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;

            if (state.autoUpdate) {
                elapsed += dt * state.speed;
                drawFrame(elapsed);
                canvasTexture.update();
            }
        });

        renderTestPane(redGPUContext, state, screenMaterial);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createEqualizerCanvas = () => {
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = 640;
    srcCanvas.height = 360;
    const ctx2d = srcCanvas.getContext('2d');

    const grad = ctx2d.createLinearGradient(0, 0, 640, 360);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#083344');

    const drawFrame = (elapsed) => {
        const phase = elapsed * 1.8;

        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, 640, 360);

        for (let i = 0; i < 24; i++) {
            const x = 32 + i * 24;
            const h = 40 + Math.abs(Math.sin(phase * 1.4 + i * 0.45)) * 150;
            ctx2d.fillStyle = i % 2 === 0 ? '#22d3ee' : '#a855f7';
            ctx2d.fillRect(x, 310 - h, 14, h);
        }

        ctx2d.strokeStyle = '#38bdf8';
        ctx2d.lineWidth = 4;
        ctx2d.beginPath();
        for (let x = 0; x <= 640; x += 8) {
            const y = 120 + Math.sin(x * 0.02 + phase * 2.2) * 36;
            if (x === 0) ctx2d.moveTo(x, y);
            else ctx2d.lineTo(x, y);
        }
        ctx2d.stroke();

        ctx2d.fillStyle = '#f8fafc';
        ctx2d.font = 'bold 28px monospace';
        ctx2d.fillText('RedGPU CanvasTexture LIVE', 32, 54);
        ctx2d.fillStyle = '#38bdf8';
        ctx2d.font = '18px monospace';
        ctx2d.fillText(`TIME ${elapsed.toFixed(1)}s  |  640x360`, 32, 84);
    };

    drawFrame(0);
    return {srcCanvas, drawFrame};
};

const renderTestPane = (redGPUContext, state, screenMaterial) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'CanvasTexture', expanded: true});
            folder.addBinding(state, 'autoUpdate');
            folder.addBinding(state, 'speed', {min: 0.2, max: 3.0, step: 0.1});
            folder.addBinding(screenMaterial, 'opacity', {min: 0, max: 1, step: 0.01});
        }
    });
};
