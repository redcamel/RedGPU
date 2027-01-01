import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Multi-View & OrthographicCamera Picking 예제
 * [EN] Multi-View & OrthographicCamera Picking example
 *
 * [KO] 4분할 Multi-View(Perspective 2 + Orthographic 2)와 renderScale 변경 환경에서 GPU 피킹 및 Raycaster3D 교차 지점 정확도를 검증합니다.
 * [EN] Verifies GPU picking and Raycaster3D hit accuracy across a 4-way Multi-View layout (2 Perspective + 2 Orthographic) with dynamic renderScale.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        redGPUContext.backgroundColor.setColorByHEX('#18131d');

        const scene = new RedGPU.Display.Scene();
        const dirLight = new RedGPU.Light.DirectionalLight();
        dirLight.lux = 32000;
        dirLight.elevation = 48;
        dirLight.azimuth = 35;
        scene.lightManager.addDirectionalLight(dirLight);

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 24000);
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 3600);
        skybox.blur = 0.92;

        // [KO] 4분할 Multi-View 구성: 좌상단/우하단 Perspective, 우상단(Top)/좌하단(Front) Orthographic
        // [EN] 4-way Multi-View setup: TL/BR Perspective, TR (Top) / BL (Front) Orthographic
        const perspectiveControllerTL = new RedGPU.Camera.OrbitController(redGPUContext);
        perspectiveControllerTL.distance = 14.5;
        perspectiveControllerTL.tilt = -24;
        perspectiveControllerTL.pan = 28;

        const viewTL = new RedGPU.Display.View3D(redGPUContext, scene, perspectiveControllerTL, 'Perspective (TL)');
        viewTL.ibl = ibl;
        viewTL.skybox = skybox;
        viewTL.setPosition(0, 0);
        viewTL.setSize('50%', '50%');
        redGPUContext.addView(viewTL);

        const orthoTopCamera = new RedGPU.Camera.OrthographicCamera();
        orthoTopCamera.setPosition(0, 20, 0.001);
        orthoTopCamera.lookAt(0, 0, 0);

        const viewTR = new RedGPU.Display.View3D(redGPUContext, scene, orthoTopCamera, 'Orthographic Top (TR)');
        viewTR.ibl = ibl;
        viewTR.skybox = skybox;
        viewTR.setPosition('50%', 0);
        viewTR.setSize('50%', '50%');
        redGPUContext.addView(viewTR);

        const orthoFrontCamera = new RedGPU.Camera.OrthographicCamera();
        orthoFrontCamera.setPosition(0, 0, 20);
        orthoFrontCamera.lookAt(0, 0, 0);

        const viewBL = new RedGPU.Display.View3D(redGPUContext, scene, orthoFrontCamera, 'Orthographic Front (BL)');
        viewBL.ibl = ibl;
        viewBL.skybox = skybox;
        viewBL.setPosition(0, '50%');
        viewBL.setSize('50%', '50%');
        redGPUContext.addView(viewBL);

        const perspectiveControllerBR = new RedGPU.Camera.OrbitController(redGPUContext);
        perspectiveControllerBR.distance = 14.5;
        perspectiveControllerBR.tilt = -20;
        perspectiveControllerBR.pan = -42;

        const viewBR = new RedGPU.Display.View3D(redGPUContext, scene, perspectiveControllerBR, 'Perspective (BR)');
        viewBR.ibl = ibl;
        viewBR.skybox = skybox;
        viewBR.setPosition('50%', '50%');
        viewBR.setSize('50%', '50%');
        redGPUContext.addView(viewBR);

        const updateOrthoBounds = (camera, screenRectObject) => {
            const aspect = screenRectObject.height > 0 ? screenRectObject.width / screenRectObject.height : 1;
            const halfH = 7.2;
            const halfW = halfH * aspect;
            camera.left = -halfW;
            camera.right = halfW;
            camera.bottom = -halfH;
            camera.top = halfH;
        };

        updateOrthoBounds(orthoTopCamera, viewTR.screenRectObject);
        updateOrthoBounds(orthoFrontCamera, viewBL.screenRectObject);

        viewTR.onResize = ({screenRectObject}) => updateOrthoBounds(orthoTopCamera, screenRectObject);
        viewBL.onResize = ({screenRectObject}) => updateOrthoBounds(orthoFrontCamera, screenRectObject);

        const eventState = {
            type: 'None',
            target: 'None',
            distance: 0,
            point: '0.00, 0.00, 0.00',
            localPoint: '0.00, 0.00, 0.00',
            uv: '0.000, 0.000'
        };

        // [KO] Raycaster3D 교차 지점(e.point)을 4개 뷰 모두에서 시각화할 발광 마커 구체 생성
        // [EN] Create an emissive marker sphere visualizing the Raycaster3D hit point (e.point) across all 4 views
        const markerMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        markerMat.baseColorFactor = [0.22, 0.85, 1.0, 1.0];
        markerMat.emissiveFactor = [0.35, 0.92, 1.0];
        markerMat.roughnessFactor = 0.2;

        const marker = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.18, 18, 18, 18),
            markerMat
        );
        marker.setScale(0, 0, 0);
        scene.addChild(marker);

        const uvTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../../assets/UV_Grid_Sm.jpg');
        const primitives = [
            {
                name: 'TorusKnot',
                geom: new RedGPU.Primitive.TorusKnot(redGPUContext, 1.55, 0.45, 96, 24, 2, 3),
                pos: [-5.2, 0, 0.8],
                metallic: 0.15,
                roughness: 0.28
            },
            {
                name: 'Cylinder',
                geom: new RedGPU.Primitive.Cylinder(redGPUContext, 1.2, 1.2, 3.0, 32),
                pos: [-2.6, 0, -2.2],
                metallic: 0.1,
                roughness: 0.42
            },
            {
                name: 'Box',
                geom: new RedGPU.Primitive.Box(redGPUContext, 2.4, 2.4, 2.4),
                pos: [0, 0, 0.6],
                metallic: 0.05,
                roughness: 0.35
            },
            {
                name: 'Torus',
                geom: new RedGPU.Primitive.Torus(redGPUContext, 1.5, 0.42, 32, 36),
                pos: [2.6, 0, -2.2],
                rotX: 90,
                metallic: 0.2,
                roughness: 0.25
            },
            {
                name: 'Sphere',
                geom: new RedGPU.Primitive.Sphere(redGPUContext, 1.55, 32, 32, 32),
                pos: [5.2, 0, 0.8],
                metallic: 0.15,
                roughness: 0.28
            }
        ];

        primitives.forEach((p) => {
            const material = new RedGPU.Material.PBRMaterial(redGPUContext);
            material.baseColorTexture = uvTexture;
            material.metallicFactor = p.metallic;
            material.roughnessFactor = p.roughness;
            material.useTint = true;
            material.tintBlendMode = RedGPU.Material.TINT_BLEND_MODE.SCREEN;
            material.tint.setColorByRGBA(56, 217, 255, 0);

            const mesh = new RedGPU.Display.Mesh(redGPUContext, p.geom, material);
            mesh.name = p.name;
            mesh.setPosition(...p.pos);
            if (p.rotX) mesh.rotationX = p.rotX;
            scene.addChild(mesh);

            let selected = false;

            const applyTint = (hovered) => {
                if (selected) {
                    material.tint.setColorByRGBA(245, 158, 11, hovered ? 0.52 : 0.38);
                } else if (hovered) {
                    material.tint.setColorByRGBA(56, 217, 255, 0.28);
                } else {
                    material.tint.setColorByRGBA(56, 217, 255, 0);
                }
            };

            // [KO] Multi-View 피킹 검증용 마우스 이벤트(OVER, MOVE, OUT, CLICK) 등록
            // [EN] Register mouse events (OVER, MOVE, OUT, CLICK) to verify Multi-View picking
            const updateHitMarker = (e) => {
                eventState.type = e.type;
                eventState.target = e.target.name;
                if (e.faceIndex !== -1) {
                    marker.setPosition(e.point[0], e.point[1], e.point[2]);
                    marker.setScale(1, 1, 1);
                    eventState.distance = Number(e.distance.toFixed(3));
                    eventState.point = `${e.point[0].toFixed(2)}, ${e.point[1].toFixed(2)}, ${e.point[2].toFixed(2)}`;
                    eventState.localPoint = `${e.localPoint[0].toFixed(2)}, ${e.localPoint[1].toFixed(2)}, ${e.localPoint[2].toFixed(2)}`;
                    eventState.uv = `${e.uv[0].toFixed(3)}, ${e.uv[1].toFixed(3)}`;
                }
            };

            mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.OVER, (e) => {
                applyTint(true);
                updateHitMarker(e);
            });
            mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.MOVE, (e) => {
                updateHitMarker(e);
            });
            mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.CLICK, (e) => {
                selected = !selected;
                applyTint(true);
                updateHitMarker(e);
            });
            mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.OUT, (e) => {
                applyTint(false);
                marker.setScale(0, 0, 0);
                eventState.type = e.type;
            });
        });

        createViewportOverlay();

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, eventState);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createViewportOverlay = () => {
    const dividerH = document.createElement('div');
    dividerH.className = 'view-divider-h';
    const dividerV = document.createElement('div');
    dividerV.className = 'view-divider-v';
    document.body.append(dividerH, dividerV);

    const labels = [
        {className: 'view-label view-label-tl', text: 'Perspective (0, 0)'},
        {className: 'view-label view-label-tr', text: 'Orthographic Top (50%, 0)'},
        {className: 'view-label view-label-bl', text: 'Orthographic Front (0, 50%)'},
        {className: 'view-label view-label-br', text: 'Perspective (50%, 50%)'}
    ];
    labels.forEach(({className, text}) => {
        const el = document.createElement('div');
        el.className = className;
        el.textContent = text;
        document.body.appendChild(el);
    });
};

const renderTestPane = (redGPUContext, eventState) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const contextFolder = pane.addFolder({title: 'RedGPUContext', expanded: true});
            contextFolder.addBinding(redGPUContext, 'renderScale', {min: 0.5, max: 1.5, step: 0.25});

            const hitFolder = pane.addFolder({title: 'Picking Hit Info', expanded: true});
            hitFolder.addBinding(eventState, 'type', {readonly: true, interval: 50});
            hitFolder.addBinding(eventState, 'target', {readonly: true, interval: 50});
            hitFolder.addBinding(eventState, 'distance', {readonly: true, interval: 50});
            hitFolder.addBinding(eventState, 'point', {readonly: true, interval: 50});
            hitFolder.addBinding(eventState, 'localPoint', {readonly: true, interval: 50});
            hitFolder.addBinding(eventState, 'uv', {readonly: true, interval: 50});
        }
    });
};
