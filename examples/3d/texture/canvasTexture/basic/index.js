import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] CanvasTexture - 2D 캔버스 실시간 텍스처 예제
 * [EN] CanvasTexture - Live 2D Canvas Texture Example
 *
 * [KO] 2D HTMLCanvasElement에 그린 실시간 그래픽을 CanvasTexture.update()로 BitmapMaterial · PhongMaterial · PBRMaterial 3종에 동시 반영합니다.
 * [EN] Uploads live 2D HTMLCanvasElement graphics onto BitmapMaterial, PhongMaterial, and PBRMaterial simultaneously via CanvasTexture.update().
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 10.4;
        controller.tilt = -14;
        controller.pan = 0;
        controller.centerY = -0.15;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.direction = [-0.6, -1.0, -0.8];
        directionalLight.intensity = 1.6;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.9;
        redGPUContext.addView(view);

        // [KO] 2D 캔버스 생성 및 CanvasTexture로 3종 재질에 동시 바인딩
        // [EN] Create a 2D canvas and bind it to 3 materials simultaneously via CanvasTexture
        const sourceCanvas = document.createElement('canvas');
        sourceCanvas.width = 512;
        sourceCanvas.height = 512;
        const ctx2d = sourceCanvas.getContext('2d');

        const state = {
            autoUpdate: true,
            bgColor: '#0f172a',
            accentColor: '#38bdf8',
        };

        const draw2D = (elapsed) => {
            const angle = elapsed * 2.0;
            const cx = 256 + Math.cos(angle) * 104;
            const cy = 266 + Math.sin(angle) * 104;

            ctx2d.fillStyle = state.bgColor;
            ctx2d.fillRect(0, 0, 512, 512);

            // Subtle 2D grid
            ctx2d.strokeStyle = 'rgba(255, 255, 255, 0.06)';
            ctx2d.lineWidth = 1;
            ctx2d.beginPath();
            for (let i = 64; i < 512; i += 64) {
                ctx2d.moveTo(i, 0);
                ctx2d.lineTo(i, 512);
                ctx2d.moveTo(0, i);
                ctx2d.lineTo(512, i);
            }
            ctx2d.stroke();

            // Outer accent frame
            ctx2d.strokeStyle = state.accentColor;
            ctx2d.lineWidth = 8;
            ctx2d.strokeRect(16, 16, 480, 480);

            // Orbital ring & progress arc
            ctx2d.strokeStyle = 'rgba(255, 255, 255, 0.14)';
            ctx2d.lineWidth = 4;
            ctx2d.beginPath();
            ctx2d.arc(256, 266, 104, 0, Math.PI * 2);
            ctx2d.stroke();

            ctx2d.strokeStyle = state.accentColor;
            ctx2d.lineWidth = 6;
            ctx2d.beginPath();
            ctx2d.arc(256, 266, 104, angle - 1.1, angle);
            ctx2d.stroke();

            // Orbiting indicator
            ctx2d.fillStyle = state.accentColor;
            ctx2d.beginPath();
            ctx2d.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx2d.fill();

            ctx2d.fillStyle = '#f8fafc';
            ctx2d.font = 'bold 32px system-ui, sans-serif';
            ctx2d.textAlign = 'center';
            ctx2d.fillText('RedGPU CanvasTexture', 256, 86, 430);

            ctx2d.fillStyle = '#e2e8f0';
            ctx2d.font = 'bold 32px monospace';
            ctx2d.fillText(`TIME: ${elapsed.toFixed(1)}s`, 256, 452);
        };
        draw2D(0);

        const canvasTexture = new RedGPU.Resource.CanvasTexture(redGPUContext, sourceCanvas, {
            useMipmap: true,
        });

        const bitmapMat = new RedGPU.Material.BitmapMaterial(redGPUContext, canvasTexture);
        const bitmapMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2.2, 2.2, 2.2),
            bitmapMat
        );
        bitmapMesh.setPosition(-3.4, 0.2, 0);
        scene.addChild(bitmapMesh);

        const sphereGeo = new RedGPU.Primitive.Sphere(redGPUContext, 1.35, 48, 48);

        const phongMat = new RedGPU.Material.PhongMaterial(redGPUContext);
        phongMat.diffuseTexture = canvasTexture;
        phongMat.shininess = 48;
        const phongMesh = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, phongMat);
        phongMesh.setPosition(0, 0.2, 0);
        scene.addChild(phongMesh);

        const pbrMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        pbrMat.baseColorTexture = canvasTexture;
        pbrMat.metallicFactor = 0.25;
        pbrMat.roughnessFactor = 0.28;
        const pbrMesh = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, pbrMat);
        pbrMesh.setPosition(3.4, 0.2, 0);
        scene.addChild(pbrMesh);

        const addLabel = (title, x) => {
            const label = new RedGPU.Display.TextField3D(
                redGPUContext,
                `<b style="color:#ffffff">${title}</b>`
            );
            label.fontFamily = 'sans-serif';
            label.fontSize = 17;
            label.background = 'transparent';
            label.usePixelSize = true;
            label.setPosition(x, -1.95, 0);
            scene.addChild(label);
        };

        addLabel('BitmapMaterial', -3.4);
        addLabel('PhongMaterial', 0);
        addLabel('PBRMaterial', 3.4);

        let prevTime = 0;
        let elapsed = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;

            bitmapMesh.rotationY += dt * 22;
            phongMesh.rotationY += dt * 18;
            pbrMesh.rotationY -= dt * 18;

            if (state.autoUpdate) {
                elapsed += dt;
                draw2D(elapsed);
                canvasTexture.update();
            }
        });

        renderTestPane(redGPUContext, state, () => {
            draw2D(elapsed);
            canvasTexture.update();
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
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
