import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Screen To World 예제
 * [EN] Screen To World example
 *
 * [KO] 2D 화면 좌표(마우스 좌표 등)를 3D 월드 좌표로 변환하는 방법을 시연합니다.
 * [EN] Demonstrates how to transform 2D screen coordinates (like mouse coordinates) into 3D world coordinates.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        // 1. [KO] 카메라 컨트롤러 설정
        // [EN] Setup Camera Controller
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 15;
        controller.tilt = -45;

        // 2. [KO] 씬 및 뷰 구성
        // [EN] Configure Scene and View
        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 30000);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 1.0;
        view.grid = true;
        redGPUContext.addView(view);

        // 3. [KO] 데모 요소 설정 (타겟 메시, 마우스 이벤트, 정보 표시 UI)
        // [EN] Setup Demo Elements (Target Mesh, Mouse Events, Info UI)
        const demo = setupSimpleDemo(redGPUContext, scene, view);

        // 4. [KO] 조명 설정
        // [EN] Setup Lighting
        setupLighting(scene);

        // 5. [KO] 렌더러 생성 및 루프 시작
        // [EN] Create Renderer and Start Loop
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            // [KO] 정보 표시 UI 업데이트
            // [EN] Update Info Display UI
            updateInfoDisplay(demo);
        });

        // 6. [KO] 테스트용 GUI 렌더링
        // [EN] Render Test GUI
        renderTestPane(redGPUContext);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext);
};

function setupSimpleDemo(redGPUContext, scene, view) {
    // [KO] 타겟 메시 생성 (빨간색 PBR 구체)
    // [EN] Create target mesh (red PBR sphere)
    const material = new RedGPU.Material.PBRMaterial(redGPUContext);
    material.baseColorFactor = [0.92, 0.32, 0.32, 1.0];
    material.metallicFactor = 0.65;
    material.roughnessFactor = 0.22;

    const targetMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.8, 32, 32),
        material
    );
    scene.addChild(targetMesh);

    // [KO] 정보 표시용 오버레이 UI 생성
    // [EN] Create information display overlay UI
    const infoDisplay = createInfoDisplay();

    // [KO] 마우스 데이터 상태 객체
    // [EN] Mouse data state object
    const mouseData = {
        screen: {x: 0, y: 0},
        world: {x: 0, y: 0, z: 0},
        isInCanvas: false
    };

    // [KO] 마우스 이벤트 리스너 등록
    // [EN] Register mouse event listeners
    setupMouseEvents(canvas, view, targetMesh, mouseData);

    return {
        targetMesh,
        infoDisplay,
        mouseData,
        view
    };
}

function setupMouseEvents(canvas, view, targetMesh, mouseData) {
    canvas.addEventListener('mousemove', (event) => {
        const rect = canvas.getBoundingClientRect();

        // [KO] 마우스의 화면 좌표 계산 (CSS 픽셀)
        // [EN] Calculate mouse screen coordinates (CSS pixels)
        mouseData.screen.x = event.clientX - rect.left;
        mouseData.screen.y = event.clientY - rect.top;
        mouseData.isInCanvas = true;

        // [KO] 🌍 Screen to World 변환 수행
        // [EN] 🌍 Perform Screen to World transformation
        const worldCoords = view.screenToWorld(mouseData.screen.x, mouseData.screen.y);

        mouseData.world.x = worldCoords[0];
        mouseData.world.y = worldCoords[1];
        mouseData.world.z = worldCoords[2];

        // [KO] 타겟 메시를 변환된 월드 좌표로 이동
        // [EN] Move target mesh to the transformed world coordinates
        targetMesh.setPosition(worldCoords[0], worldCoords[1], worldCoords[2]);
    });

    canvas.addEventListener('mouseleave', () => {
        mouseData.isInCanvas = false;
    });

    canvas.addEventListener('mouseenter', () => {
        mouseData.isInCanvas = true;
    });
}

function createInfoDisplay() {
    const infoDisplay = document.createElement('div');
    infoDisplay.className = 'info-panel';
    document.body.appendChild(infoDisplay);
    return infoDisplay;
}

function updateInfoDisplay(demo) {
    const {targetMesh, mouseData, view} = demo;
    const devicePixelRatio = window.devicePixelRatio || 1;

    // [KO] World to Screen 역변환 수행 (검증용)
    // [EN] Perform World to Screen reverse transformation (for validation)
    const targetScreenPoint = targetMesh.getScreenPoint(view);

    demo.infoDisplay.innerHTML = `
        <div style="border-bottom: 1px solid #eee; padding-bottom: 12px; margin-bottom: 12px;">
            <div style="font-weight: 600; margin-bottom: 8px; color: #2563eb;">
                🖱️ Mouse Information
            </div>
            <div style="display: grid; grid-template-columns: auto 1fr; gap: 8px 12px; font-size: 11px;">
                <span style="color: #6b7280;">CSS Pixel:</span>
                <span style=" color: #dc2626;">(${mouseData.screen.x.toFixed(0)}, ${mouseData.screen.y.toFixed(0)})</span>
                
                <span style="color: #6b7280;">Device Pixel:</span>
                <span style=" color: #dc2626;">(${(mouseData.screen.x * devicePixelRatio).toFixed(0)}, ${(mouseData.screen.y * devicePixelRatio).toFixed(0)})</span>
                
                <span style="color: #6b7280;">World Coord:</span>
                <span style=" color: #059669;">(${mouseData.world.x.toFixed(2)}, ${mouseData.world.y.toFixed(2)}, ${mouseData.world.z.toFixed(2)})</span>
                
                <span style="color: #6b7280;">Status:</span>
                <span style="color: ${mouseData.isInCanvas ? '#059669' : '#dc2626'};">
                    ${mouseData.isInCanvas ? '✅ Inside Canvas' : '❌ Outside Canvas'}
                </span>
            </div>
        </div>
        
        <div style="border-bottom: 1px solid #eee; padding-bottom: 12px; margin-bottom: 12px;">
            <div style="font-weight: 600; margin-bottom: 8px; color: #dc2626;">
                🎯 Target Mesh
            </div>
            <div style="display: grid; grid-template-columns: auto 1fr; gap: 8px 12px; font-size: 11px;">
                <span style="color: #6b7280;">World Position:</span>
                <span style=" color: #059669;">(${targetMesh.x.toFixed(2)}, ${targetMesh.y.toFixed(2)}, ${targetMesh.z.toFixed(2)})</span>
                
                <span style="color: #6b7280;">Screen Position:</span>
                <span style=" color: #dc2626;">(${targetScreenPoint[0].toFixed(1)}, ${targetScreenPoint[1].toFixed(1)})</span>
            </div>
        </div>
        
        <div style="border-bottom: 1px solid #eee; padding-bottom: 12px; margin-bottom: 12px;">
            <div style="font-weight: 600; margin-bottom: 8px; color: #7c3aed;">
                🖥️ Display Information
            </div>
            <div style="display: grid; grid-template-columns: auto 1fr; gap: 8px 12px; font-size: 11px;">
                <span style="color: #6b7280;">Device Pixel Ratio:</span>
                <span style="">${devicePixelRatio}x</span>
                
                <span style="color: #6b7280;">Canvas Size:</span>
                <span style="">${canvas.width} × ${canvas.height}</span>
                
                <span style="color: #6b7280;">ViewPort Size:</span>
                <span style="">${view.pixelRectArray[2]} × ${view.pixelRectArray[3]}</span>
            </div>
        </div>
        
        <div style="font-size: 10px; color: #6b7280; text-align: center; line-height: 1.5;">
            💡 Move your mouse to control the red sphere<br>
            ScreenToWorld transformation applied in real-time
        </div>
    `;
}

function setupLighting(scene) {
    const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
    scene.lightManager.addDirectionalLight(directionalLight);
    scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
}
