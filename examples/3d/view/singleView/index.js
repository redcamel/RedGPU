import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Single View3D 예제
 * [EN] Single View3D example
 *
 * [KO] 단일 View3D 객체를 생성하고 축·그리드 헬퍼 및 뷰포트 크기·위치 옵션을 제어하는 기본 방법을 보여줍니다.
 * [EN] Demonstrates how to create a single View3D object and control its axis/grid helpers and viewport size/position options.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8;
        controller.tilt = -25;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#161b26');

        // [KO] 단일 3D 뷰(View3D) 생성 및 컨텍스트 등록
        // [EN] Create a single 3D view (View3D) and register to context
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.axis = true;
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] View3D 중심 확인용 단순 ColorMaterial 박스 1개 추가
        // [EN] Add a single simple ColorMaterial box at the View3D origin
        const geometry = new RedGPU.Primitive.Box(redGPUContext, 1.5, 1.5, 1.5);
        const material = new RedGPU.Material.ColorMaterial(redGPUContext, '#38bdf8');
        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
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
        viewList: true
    });
};
