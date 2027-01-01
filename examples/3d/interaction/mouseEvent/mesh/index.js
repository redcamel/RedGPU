import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Mesh Mouse Event 예제
 * [EN] Mesh Mouse Event example
 *
 * [KO] Mesh 객체에서 발생하는 마우스 피킹 이벤트(MOVE, DOWN, UP, OVER, OUT, CLICK)와 3D 적중 좌표(point)·스케일/발광 피드백 처리를 시연합니다.
 * [EN] Demonstrates mouse picking events (MOVE, DOWN, UP, OVER, OUT, CLICK) on PBR Mesh objects with a live 3D hit-point marker and spring/emissive feedback.
 */

const EVENT_ACCENTS = {
    move: [0.22, 0.85, 1.0],
    down: [1.0, 0.23, 0.55],
    up: [1.0, 0.70, 0.28],
    over: [0.20, 0.83, 0.60],
    out: [0.98, 0.44, 0.52],
    click: [0.66, 0.33, 0.97],
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.8;
        controller.tilt = -38;
        controller.pan = 0;
        controller.centerY = 0.05;
        controller.speedDistance = 0.2;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/pisa.hdr', 4000);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 2200);
        view.skybox.blur = 0.85;
        redGPUContext.addView(view);

        const dirLight = new RedGPU.Light.DirectionalLight();
        dirLight.lux = 22000;
        dirLight.elevation = 55;
        dirLight.azimuth = 35;
        scene.lightManager.addDirectionalLight(dirLight);

        const hitMarker = createHitMarker(redGPUContext, scene);

        const eventState = {
            type: 'None',
            target: 'None',
            pickingId: 0,
            mouseX: 0,
            mouseY: 0,
            distance: 0,
            faceIndex: -1,
            point: '0.00, 0.00, 0.00',
            localPoint: '0.00, 0.00, 0.00',
            uv: '0.000, 0.000'
        };

        const {items, pulses, pressWeights} = createSampleMeshes(redGPUContext, scene, eventState, hitMarker);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
            for (let i = 0; i < items.length; i++) {
                const p = pulses[i];
                if (p > 0.001) {
                    const nextP = p * 0.86;
                    pulses[i] = nextP < 0.002 ? 0 : nextP;
                    const item = items[i];
                    item.mesh.y = -pulses[i] * pressWeights[i];
                    const acc = item.accent;
                    item.material.emissiveFactor = [
                        acc[0] * pulses[i],
                        acc[1] * pulses[i],
                        acc[2] * pulses[i],
                    ];
                }
            }
        });

        renderTestPane(redGPUContext, eventState);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createHitMarker = (redGPUContext, scene) => {
    const markerMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    markerMat.baseColorFactor = [1.0, 1.0, 1.0, 1.0];
    markerMat.emissiveFactor = [0.6, 0.95, 1.0];
    markerMat.roughnessFactor = 0.2;

    const marker = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.11, 16, 16, 16),
        markerMat
    );
    marker.setPosition(0, -100, 0);
    scene.addChild(marker);
    return marker;
};

const createSampleMeshes = (redGPUContext, scene, eventState, hitMarker) => {
    const geometry = new RedGPU.Primitive.RoundedBox(redGPUContext, 1.95, 0.48, 1.45, 1, 1, 1, 0.16, 6);
    const eventTypes = Object.values(RedGPU.Picking.PICKING_EVENT_TYPE);
    const items = [];
    const pulses = new Float32Array(eventTypes.length);
    const pressWeights = new Float32Array(eventTypes.length);

    const cols = 3;
    const spacingX = 2.55;
    const spacingZ = 2.35;

    // [KO] 6종 피킹 이벤트별 촉각 3D 타일(키캡) 생성 및 3x2 배치
    // [EN] Create tactile 3D tiles per picking event type in a clean 3x2 layout
    eventTypes.forEach((eventName, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const x = (col - 1) * spacingX;
        const z = (row - 0.5) * spacingZ;
        const accent = EVENT_ACCENTS[eventName] || [0.5, 0.7, 1.0];

        // [KO] 이벤트 성격별 피드백 차등화 (click/down/up: 물리 눌림 + 발광, over/out/move: 절제된 발광·히트 마커 중심)
        // [EN] Differentiate feedback by event nature (click/down/up: physical press + glow; over/out/move: subtle glow & hit-marker)
        const isPressEvent = eventName === 'click' || eventName === 'down' || eventName === 'up';
        const pulseStrength = isPressEvent ? 1.15 : (eventName === 'move' ? 0.28 : 0.42);
        pressWeights[index] = isPressEvent ? 0.16 : 0.0;

        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = [
            0.12 + accent[0] * 0.45,
            0.12 + accent[1] * 0.45,
            0.14 + accent[2] * 0.45,
            1.0
        ];
        material.metallicFactor = 0.28;
        material.roughnessFactor = 0.24;

        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        mesh.name = `Mesh_${eventName}`;
        mesh.setPosition(x, 0, z);
        scene.addChild(mesh);

        items.push({mesh, material, accent});

        mesh.addListener(eventName, (e) => {
            pulses[index] = pulseStrength;
            hitMarker.setPosition(e.point[0], e.point[1], e.point[2]);

            eventState.type = e.type;
            eventState.target = e.target.name;
            eventState.pickingId = e.pickingId;
            eventState.mouseX = Math.round(e.mouseX);
            eventState.mouseY = Math.round(e.mouseY);
            eventState.distance = Number(e.distance.toFixed(3));
            eventState.faceIndex = e.faceIndex;
            eventState.point = `${e.point[0].toFixed(2)}, ${e.point[1].toFixed(2)}, ${e.point[2].toFixed(2)}`;
            eventState.localPoint = `${e.localPoint[0].toFixed(2)}, ${e.localPoint[1].toFixed(2)}, ${e.localPoint[2].toFixed(2)}`;
            eventState.uv = `${e.uv[0].toFixed(3)}, ${e.uv[1].toFixed(3)}`;
        });

        const label = new RedGPU.Display.TextField3D(redGPUContext);
        label.text =
            `<span style="display:inline-block;text-shadow:0 2px 10px rgba(0,0,0,0.75);">` +
            `<span style="color:rgba(255,255,255,0.55);font-weight:500;">on</span> ` +
            `<span style="color:#ffffff;font-weight:700;">${eventName}</span>` +
            `</span>`;
        label.fontSize = 44;
        label.lineHeight = 1.2;
        label.padding = '4px 12px';
        label.worldSize = 0.34;
        label.useBillboard = true;
        label.setPosition(x, 0.58, z);
        scene.addChild(label);
    });

    return {items, pulses, pressWeights};
};

const renderTestPane = (redGPUContext, eventState) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'PickingEvent', expanded: true});
            folder.addBinding(eventState, 'type', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'target', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'pickingId', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'mouseX', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'mouseY', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'distance', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'faceIndex', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'point', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'localPoint', {readonly: true, interval: 50});
            folder.addBinding(eventState, 'uv', {readonly: true, interval: 50});
        }
    });
};
