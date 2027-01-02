import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] 다중 캔버스 컨텍스트 격리 예제
 * [EN] Multi-Canvas Context Isolation Example
 *
 * [KO] 두 개의 독립된 RedGPUContext에서 SkyAtmosphere와 PBR 씬을 동시 구동하고, 한쪽 컨텍스트를 소멸·재생성해도 다른 컨텍스트에 영향이 없음을 시연합니다.
 * [EN] Runs two independent RedGPUContexts with SkyAtmosphere and PBR scenes side-by-side, demonstrating isolated destruction and recreation without affecting the other context.
 */

const setupContext = ({
                          containerId,
                          statusMsgId,
                          btnDestroyId,
                          btnCreateId,
                          baseColorFactor,
                          sunElevation,
                          sunAzimuth,
                          rotationDir
                      }) => {
    const container = document.getElementById(containerId);
    const statusMsg = document.getElementById(statusMsgId);
    const btnDestroy = document.getElementById(btnDestroyId);
    const btnCreate = document.getElementById(btnCreateId);
    const defaultStatusText = statusMsg.textContent;

    let activeContext = null;
    let activeRenderer = null;
    let initGeneration = 0;

    // [KO] 초기화 및 구동 함수
    // [EN] Initialization and run function
    const init = () => {
        const generation = ++initGeneration;

        const existingCanvas = container.querySelector('canvas');
        if (existingCanvas) existingCanvas.remove();

        const canvas = document.createElement('canvas');
        container.appendChild(canvas);

        statusMsg.textContent = defaultStatusText;
        statusMsg.style.display = 'none';
        container.classList.remove('destroyed');
        btnDestroy.style.display = 'inline-block';
        btnCreate.style.display = 'none';

        RedGPU.init(
            canvas,
            (redGPUContext) => {
                // [KO] 비동기 초기화 도중 소멸/재초기화된 경우 즉시 리소스 정리
                // [EN] Immediately clean up if destroyed or re-initialized during async init
                if (generation !== initGeneration) {
                    redGPUContext.destroy();
                    return;
                }

                activeContext = redGPUContext;

                const controller = new RedGPU.Camera.OrbitController(redGPUContext);
                controller.distance = 5.6;
                controller.tilt = -12;

                const scene = new RedGPU.Display.Scene();
                const directionalLight = new RedGPU.Light.DirectionalLight();
                directionalLight.elevation = sunElevation;
                directionalLight.azimuth = sunAzimuth;
                scene.lightManager.addDirectionalLight(directionalLight);

                const material = new RedGPU.Material.PBRMaterial(redGPUContext);
                material.baseColorFactor = baseColorFactor;
                material.metallicFactor = 0.72;
                material.roughnessFactor = 0.22;

                const geometry = new RedGPU.Primitive.TorusKnot(redGPUContext, 1.0, 0.36, 160, 64);
                const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
                scene.addChild(mesh);

                const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
                view.skyAtmosphere = new RedGPU.Display.SkyAtmosphere(redGPUContext);
                redGPUContext.addView(view);

                const renderer = new RedGPU.Renderer();
                activeRenderer = renderer;

                let prevTime = 0;
                renderer.start(redGPUContext, (time) => {
                    const dt = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
                    prevTime = time;
                    mesh.rotationY += dt * 42 * rotationDir;
                });
            },
            (failReason) => {
                if (generation !== initGeneration) return;
                console.error(`[${containerId}] Initialization failed:`, failReason);
                canvas.remove();
                statusMsg.textContent = `Init Failed: ${failReason}`;
                statusMsg.style.display = 'block';
                container.classList.add('destroyed');
                btnDestroy.style.display = 'none';
                btnCreate.style.display = 'inline-block';
            }
        );
    };

    // [KO] 소멸 및 리소스 해제 함수
    // [EN] Destruction and resource release function
    const destroy = () => {
        initGeneration++;

        if (activeRenderer && activeContext) {
            activeRenderer.destroy(activeContext);
        }
        if (activeContext) {
            activeContext.destroy();
        }
        activeRenderer = null;
        activeContext = null;

        const canvas = container.querySelector('canvas');
        if (canvas) canvas.remove();

        statusMsg.textContent = defaultStatusText;
        statusMsg.style.display = 'block';
        container.classList.add('destroyed');

        btnDestroy.style.display = 'none';
        btnCreate.style.display = 'inline-block';
    };

    btnDestroy.addEventListener('click', destroy);
    btnCreate.addEventListener('click', init);

    init();
};

// [KO] Canvas A(석양 SkyAtmosphere) 및 Canvas B(주간 SkyAtmosphere) 독립 컨텍스트 구동
// [EN] Launch Canvas A (Sunset SkyAtmosphere) and Canvas B (Daylight SkyAtmosphere) independent contexts
setupContext({
    containerId: 'containerA',
    statusMsgId: 'statusA',
    btnDestroyId: 'btnDestroyA',
    btnCreateId: 'btnCreateA',
    baseColorFactor: [0.96, 0.28, 0.28, 1.0],
    sunElevation: 8,
    sunAzimuth: 25,
    rotationDir: 1
});

setupContext({
    containerId: 'containerB',
    statusMsgId: 'statusB',
    btnDestroyId: 'btnDestroyB',
    btnCreateId: 'btnCreateB',
    baseColorFactor: [0.22, 0.56, 0.98, 1.0],
    sunElevation: 45,
    sunAzimuth: -30,
    rotationDir: -1
});

new RedGPUExampleHelper();
