import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] TextField3D Mouse Event 예제
 * [EN] TextField3D Mouse Event example
 *
 * [KO] 3D 공간에 배치된 TextField3D 객체에서 발생하는 6종 마우스 피킹 이벤트(MOVE, DOWN, UP, OVER, OUT, CLICK)와 Zero-Rebuild GPU 틴트·3D 적중 좌표 피드백을 시연합니다.
 * [EN] Demonstrates 6 mouse picking events (MOVE, DOWN, UP, OVER, OUT, CLICK) on TextField3D objects with zero-rebuild GPU tint and a live 3D hit-point marker.
 */

const EVENT_STYLES = {
    move: {rgb: [56, 217, 255], hex: '#38d9ff'},
    down: {rgb: [255, 59, 141], hex: '#ff3b8d'},
    up: {rgb: [255, 179, 71], hex: '#ffb347'},
    over: {rgb: [52, 211, 153], hex: '#34d399'},
    out: {rgb: [251, 113, 133], hex: '#fb7185'},
    click: {rgb: [168, 85, 247], hex: '#a855f7'},
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 7.8;
        controller.tilt = -8;
        controller.pan = 0;
        controller.centerX = 0.55;
        controller.centerY = -0.05;
        controller.speedDistance = 0.2;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 22000);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 1400);
        view.skybox.blur = 0.95;
        redGPUContext.addView(view);

        const hitMarker = createHitMarker(redGPUContext, scene);

        const eventState = {
            type: 'None',
            target: 'None',
            pickingId: 0,
            mouseX: 0,
            mouseY: 0,
            distance: 0,
            point: '0.00, 0.00, 0.00',
            uv: '0.000, 0.000'
        };

        const {textFields, items, pulses, scaleWeights, zWeights} = createSampleTextField3D(
            redGPUContext,
            scene,
            eventState,
            hitMarker
        );

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
            for (let i = 0; i < items.length; i++) {
                const p = pulses[i];
                if (p > 0.001) {
                    const nextP = p * 0.93;
                    pulses[i] = nextP < 0.002 ? 0 : nextP;
                    const item = items[i];
                    const scale = 1.0 + pulses[i] * scaleWeights[i];
                    item.textField.setScale(scale, scale, scale);
                    item.textField.z = pulses[i] * zWeights[i];
                    const acc = item.rgb;
                    item.textField.material.tint.setColorByRGBA(acc[0], acc[1], acc[2], pulses[i] * 0.92);
                }
            }
        });

        renderTestPane(redGPUContext, textFields, eventState);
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
        new RedGPU.Primitive.Sphere(redGPUContext, 0.08, 16, 16, 16),
        markerMat
    );
    marker.setPosition(0, -100, 0);
    scene.addChild(marker);
    return marker;
};

const createSampleTextField3D = (redGPUContext, scene, eventState, hitMarker) => {
    const eventTypes = Object.values(RedGPU.Picking.PICKING_EVENT_TYPE);
    const textFields = [];
    const items = [];
    const pulses = new Float32Array(eventTypes.length);
    const scaleWeights = new Float32Array(eventTypes.length);
    const zWeights = new Float32Array(eventTypes.length);

    const cols = 3;
    const spacingX = 2.75;
    const spacingY = 1.55;

    // [KO] 6종 피킹 이벤트별 심플 모던 TextField3D 생성 및 3x2 정면 배치
    // [EN] Create minimal modern TextField3D cards per picking event type in a 3x2 frontal grid
    eventTypes.forEach((eventName, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const x = (col - 1) * spacingX;
        const y = (0.5 - row) * spacingY;
        const style = EVENT_STYLES[eventName] || {rgb: [120, 180, 255], hex: '#78b4ff'};
        const [r, g, b] = style.rgb;

        const isPressEvent = eventName === 'click' || eventName === 'down' || eventName === 'up';
        scaleWeights[index] = isPressEvent ? 0.22 : 0.1;
        zWeights[index] = isPressEvent ? 0.35 : 0.15;

        const textField = new RedGPU.Display.TextField3D(redGPUContext);
        textField.name = `TextField3D_${eventName}`;
        textField.text =
            `<div style="min-width:172px;text-align:center;font-weight:700;letter-spacing:0.02em;">${eventName}</div>`;
        textField.background = 'rgba(18, 22, 32, 0.9)';
        textField.border = '1px solid rgba(255, 255, 255, 0.2)';
        textField.color = '#f8fafc';
        textField.fontSize = 40;
        textField.lineHeight = 1.2;
        textField.padding = '18px 26px';
        textField.borderRadius = 16;
        textField.primitiveState.cullMode = 'none';
        textField.worldSize = 0.92;
        textField.setPosition(x, y, 0);
        textField.material.useTint = true;
        textField.material.tint.setColorByRGBA(r, g, b, 0);
        scene.addChild(textField);

        textFields.push(textField);
        items.push({textField, rgb: style.rgb});

        textField.addListener(eventName, (e) => {
            pulses[index] = 1.0;
            hitMarker.material.emissiveFactor = [r / 255, g / 255, b / 255];
            hitMarker.setPosition(e.point[0], e.point[1], e.point[2] + 0.1);

            eventState.type = e.type;
            eventState.target = e.target.name;
            eventState.pickingId = e.pickingId;
            eventState.mouseX = Math.round(e.mouseX);
            eventState.mouseY = Math.round(e.mouseY);
            eventState.distance = Number(e.distance.toFixed(3));
            eventState.point = `${e.point[0].toFixed(2)}, ${e.point[1].toFixed(2)}, ${e.point[2].toFixed(2)}`;
            eventState.uv = `${e.uv[0].toFixed(3)}, ${e.uv[1].toFixed(3)}`;
        });
    });

    return {textFields, items, pulses, scaleWeights, zWeights};
};

const renderTestPane = (redGPUContext, textFields, eventState) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const target = textFields[0];
            const updateAll = (key, value) => {
                textFields.forEach((textField) => {
                    textField[key] = value;
                });
            };

            const textFieldFolder = pane.addFolder({title: 'TextField3D', expanded: true});
            textFieldFolder.addBinding(target, 'useBillboard').on('change', (evt) => {
                updateAll('useBillboard', evt.value);
            });
            textFieldFolder.addBinding(target, 'usePixelSize').on('change', (evt) => {
                updateAll('usePixelSize', evt.value);
                updateUIState();
            });
            const fontSizeBinding = textFieldFolder.addBinding(target, 'fontSize', {
                min: 12,
                max: 128,
                step: 1
            }).on('change', (evt) => {
                updateAll('fontSize', evt.value);
            });
            const worldSizeBinding = textFieldFolder.addBinding(target, 'worldSize', {
                min: 0.1,
                max: 5,
                step: 0.01
            }).on('change', (evt) => {
                updateAll('worldSize', evt.value);
            });

            const updateUIState = () => {
                const isPixel = target.usePixelSize;
                fontSizeBinding.disabled = !isPixel;
                worldSizeBinding.disabled = isPixel;
                fontSizeBinding.refresh();
                worldSizeBinding.refresh();
            };
            updateUIState();

            const eventFolder = pane.addFolder({title: 'PickingEvent', expanded: true});
            eventFolder.addBinding(eventState, 'type', {readonly: true, interval: 50});
            eventFolder.addBinding(eventState, 'target', {readonly: true, interval: 50});
            eventFolder.addBinding(eventState, 'pickingId', {readonly: true, interval: 50});
            eventFolder.addBinding(eventState, 'mouseX', {readonly: true, interval: 50});
            eventFolder.addBinding(eventState, 'mouseY', {readonly: true, interval: 50});
            eventFolder.addBinding(eventState, 'distance', {readonly: true, interval: 50});
            eventFolder.addBinding(eventState, 'point', {readonly: true, interval: 50});
            eventFolder.addBinding(eventState, 'uv', {readonly: true, interval: 50});
        }
    });
};
