import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Scene 예제
 * [EN] Scene example
 *
 * [KO] Scene을 생성하여 3D 오브젝트를 추가하고 배경 색상·투명도(alpha) 옵션을 제어하는 방법을 보여줍니다.
 * [EN] Demonstrates creating a Scene, adding a 3D object, and configuring background color and alpha options.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8;
        controller.tilt = -25;

        // [KO] Scene 생성 및 커스텀 배경 색상·투명도(alpha) 설정
        // [EN] Create a Scene and configure custom background color and alpha
        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#5259c3');
        scene.backgroundColor.a = 0.5;

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.axis = true;
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] Scene 컨테이너에 단순 ColorMaterial 도형 1개 추가
        // [EN] Add a single simple ColorMaterial mesh to the Scene container
        const geometry = new RedGPU.Primitive.Torus(redGPUContext, 0.95, 0.34, 24, 36);
        const material = new RedGPU.Material.ColorMaterial(redGPUContext, '#fbbf24');
        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        mesh.rotationX = 55;
        scene.addChild(mesh);

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaSec = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            if (deltaSec > 0) {
                mesh.rotationY += 24 * deltaSec;
            }
        });

        renderTestPane(redGPUContext);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext, {
        scene: true
    });
};
