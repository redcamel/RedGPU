import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Raycasting (Precision Picking) 예제
 * [EN] Raycasting (Precision Picking) example
 *
 * [KO] 복잡한 지오메트리(TorusKnot 등)를 대상으로 삼각형 단위의 정밀 레이캐스팅 교차 지점(point, localPoint, faceIndex, uv)을 검출하고 실시간 호버 마커 및 클릭 핀으로 시각화합니다.
 * [EN] Detects and visualizes triangle-level precision raycasting intersection data (point, localPoint, faceIndex, uv) on complex geometries with a live hover marker and click pins.
 */

const MAX_CLICK_PINS = 12;

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 13.6;
        controller.tilt = -16;
        controller.pan = 0;
        controller.centerX = 0.65;
        controller.centerY = 0.0;
        controller.speedDistance = 0.2;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 24000);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 3600);
        view.skybox.blur = 0.92;
        redGPUContext.addView(view);

        const dirLight = new RedGPU.Light.DirectionalLight();
        dirLight.lux = 32000;
        dirLight.elevation = 48;
        dirLight.azimuth = 35;
        scene.lightManager.addDirectionalLight(dirLight);

        const eventState = {
            type: 'None',
            target: 'None',
            distance: 0,
            faceIndex: -1,
            point: '0.00, 0.00, 0.00',
            localPoint: '0.00, 0.00, 0.00',
            uv: '0.000, 0.000'
        };

        const hoverMarker = createHoverMarker(redGPUContext, scene);
        const clickPinPool = createClickPinPool(redGPUContext, scene);
        createSampleMeshes(redGPUContext, scene, eventState, hoverMarker, clickPinPool);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, eventState, clickPinPool);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createHoverMarker = (redGPUContext, scene) => {
    const coreMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    coreMat.baseColorFactor = [0.22, 0.85, 1.0, 1.0];
    coreMat.emissiveFactor = [0.35, 0.92, 1.0];
    coreMat.roughnessFactor = 0.2;

    const marker = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.14, 18, 18, 18),
        coreMat
    );
    marker.setScale(0, 0, 0);
    scene.addChild(marker);

    return marker;
};

const createClickPinPool = (redGPUContext, scene) => {
    const pinGeom = new RedGPU.Primitive.Sphere(redGPUContext, 0.14, 18, 18, 18);
    const pinMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    pinMat.baseColorFactor = [1.0, 0.72, 0.18, 1.0];
    pinMat.emissiveFactor = [1.0, 0.58, 0.08];
    pinMat.roughnessFactor = 0.2;

    const pins = [];
    for (let i = 0; i < MAX_CLICK_PINS; i++) {
        const pin = new RedGPU.Display.Mesh(redGPUContext, pinGeom, pinMat);
        pin.setScale(0, 0, 0);
        scene.addChild(pin);
        pins.push(pin);
    }

    let cursor = 0;
    return {
        place(x, y, z) {
            const pin = pins[cursor];
            cursor = (cursor + 1) % MAX_CLICK_PINS;
            pin.setPosition(x, y, z);
            pin.setScale(1, 1, 1);
        },
        clear() {
            for (let i = 0; i < pins.length; i++) {
                pins[i].setScale(0, 0, 0);
            }
            cursor = 0;
        }
    };
};

const createSampleMeshes = (redGPUContext, scene, eventState, hoverMarker, clickPinPool) => {
    const uvTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../../assets/UV_Grid_Sm.jpg');
    const primitives = [
        {
            name: 'TorusKnot',
            geom: new RedGPU.Primitive.TorusKnot(redGPUContext, 1.65, 0.5, 128, 32, 2, 3),
            pos: [-5.4, 0, 0.8],
            metallic: 0.15,
            roughness: 0.28
        },
        {
            name: 'Cylinder',
            geom: new RedGPU.Primitive.Cylinder(redGPUContext, 1.25, 1.25, 3.2, 36),
            pos: [-2.7, 0, -1.6],
            metallic: 0.1,
            roughness: 0.42
        },
        {
            name: 'Box',
            geom: new RedGPU.Primitive.Box(redGPUContext, 2.5, 2.5, 2.5),
            pos: [0, 0, 0.6],
            metallic: 0.05,
            roughness: 0.35
        },
        {
            name: 'Torus',
            geom: new RedGPU.Primitive.Torus(redGPUContext, 1.55, 0.45, 32, 48),
            pos: [2.7, 0, -1.6],
            rotX: 90,
            metallic: 0.2,
            roughness: 0.25
        },
        {
            name: 'Sphere',
            geom: new RedGPU.Primitive.Sphere(redGPUContext, 1.65, 36, 36, 36),
            pos: [5.4, 0, 0.8],
            metallic: 0.15,
            roughness: 0.28
        }
    ];

    const syncHitState = (e) => {
        eventState.type = e.type;
        eventState.target = e.target.name;
        eventState.distance = Number(e.distance.toFixed(3));
        eventState.faceIndex = e.faceIndex;
        eventState.point = `${e.point[0].toFixed(2)}, ${e.point[1].toFixed(2)}, ${e.point[2].toFixed(2)}`;
        eventState.localPoint = `${e.localPoint[0].toFixed(2)}, ${e.localPoint[1].toFixed(2)}, ${e.localPoint[2].toFixed(2)}`;
        eventState.uv = `${e.uv[0].toFixed(3)}, ${e.uv[1].toFixed(3)}`;
    };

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

        // [KO] 정밀 레이캐스팅 이벤트(OVER, MOVE, OUT, CLICK) 등록
        // [EN] Register precision raycasting events (OVER, MOVE, OUT, CLICK)
        mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.OVER, (e) => {
            e.target.material.tint.setColorByRGBA(56, 217, 255, 0.28);
            hoverMarker.setPosition(e.point[0], e.point[1], e.point[2]);
            hoverMarker.setScale(1, 1, 1);
            syncHitState(e);
        });
        mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.MOVE, (e) => {
            hoverMarker.setPosition(e.point[0], e.point[1], e.point[2]);
            hoverMarker.setScale(1, 1, 1);
            syncHitState(e);
        });
        mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.CLICK, (e) => {
            clickPinPool.place(e.point[0], e.point[1], e.point[2]);
            syncHitState(e);
        });
        mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.OUT, (e) => {
            e.target.material.tint.setColorByRGBA(56, 217, 255, 0);
            hoverMarker.setScale(0, 0, 0);
            eventState.type = e.type;
        });
    });
};

const renderTestPane = (redGPUContext, eventState, clickPinPool) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Raycasting Hit Info', expanded: true});
            folder.addBinding(eventState, 'type', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'target', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'distance', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'faceIndex', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'point', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'localPoint', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'uv', {readonly: true, interval: 50});
            folder.addButton({title: 'Clear Pins'}).on('click', () => {
                clickPinPool.clear();
            });
        }
    });
};
