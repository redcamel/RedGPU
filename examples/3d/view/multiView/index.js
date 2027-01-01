import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Multi View3D 예제
 * [EN] Multi View3D example
 *
 * [KO] 하나의 캔버스에 3개의 독립된 View3D와 Scene을 배치하고, 다양한 크기·위치 단위('%', 'px', 숫자) 및 동적 이동을 제어하는 방법을 보여줍니다.
 * [EN] Demonstrates arranging 3 independent View3D and Scene instances on a single canvas with mixed size/position units ('%', 'px', number) and dynamic positioning.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const createDemoView = (redGPUContext, bgHex, geometry, meshHex) => {
    const controller = new RedGPU.Camera.OrbitController(redGPUContext);
    controller.distance = 9;
    controller.tilt = -25;

    const scene = new RedGPU.Display.Scene();
    scene.useBackgroundColor = true;
    scene.backgroundColor.setColorByHEX(bgHex);

    const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
    view.axis = true;
    view.grid = true;
    redGPUContext.addView(view);

    const material = new RedGPU.Material.ColorMaterial(redGPUContext, meshHex);
    const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
    scene.addChild(mesh);

    return {view, mesh};
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        // [KO] 3개의 독립된 View3D · Scene · ColorMaterial 대표 도형 생성
        // [EN] Create 3 independent View3D, Scene, and ColorMaterial demo meshes
        const {view, mesh: mesh1} = createDemoView(
            redGPUContext,
            '#1a1f2c',
            new RedGPU.Primitive.Box(redGPUContext, 1.5, 1.5, 1.5),
            '#38bdf8'
        );
        const {view: view2, mesh: mesh2} = createDemoView(
            redGPUContext,
            '#2c1a24',
            new RedGPU.Primitive.Torus(redGPUContext, 0.95, 0.34, 24, 36),
            '#f43f5e'
        );
        mesh2.rotationX = 55;

        const {view: view3, mesh: mesh3} = createDemoView(
            redGPUContext,
            '#1a2c24',
            new RedGPU.Primitive.Cone(redGPUContext, 0.95, 1.8, 32),
            '#34d399'
        );

        // [KO] 방식 1: setSize / setPosition 메서드로 크기·위치 일괄 지정 ('%' 및 숫자 혼합 가능)
        // [EN] Method 1: Batch-configure size and position via setSize / setPosition ('%' and numbers)
        view.setSize('50%', '100%');
        view.setPosition(0, 0);

        // [KO] 방식 2: width, height, x, y 개별 프로퍼티로 퍼센트('%') 지정
        // [EN] Method 2: Assign individual width, height, x, y properties using percentage ('%')
        view2.width = '50%';
        view2.height = '100%';
        view2.x = '50%';
        view2.y = '0%';

        // [KO] 방식 3: 픽셀 문자열('px') 또는 숫자(px)로 고정 크기 지정
        // [EN] Method 3: Specify fixed size using pixel string ('px') or number (px)
        view3.setSize('220px', 220);

        const meshes = [mesh1, mesh2, mesh3];
        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaSec = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            if (deltaSec > 0) {
                const rotStep = 24 * deltaSec;
                for (let i = 0; i < meshes.length; i++) {
                    meshes[i].rotationY += rotStep;
                }
            }

            // [KO] 세 번째 뷰의 화면 위치를 퍼센트('%') 단위로 동적 회전 이동
            // [EN] Dynamically move the third view's position in a circular path using percentage ('%')
            view3.setPosition(
                `${Math.sin(time / 1000) * 20 + 42}%`,
                `${Math.cos(time / 1000) * 20 + 42}%`
            );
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
