import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] SpriteSheet3D Mouse Event (pickingAlphaCutoff 비교) 예제
 * [EN] SpriteSheet3D Mouse Event (pickingAlphaCutoff Comparison) example
 *
 * [KO] 애니메이션되는 SpriteSheet3D에서 pickingAlphaCutoff(0.5 vs 0)에 따른 6종 마우스 피킹 이벤트(MOVE, DOWN, UP, OVER, OUT, CLICK) 반응을 비교 시연합니다.
 * [EN] Compares 6 mouse picking events (MOVE, DOWN, UP, OVER, OUT, CLICK) on animated SpriteSheet3D between pickingAlphaCutoff 0.5 (alpha cutout) and 0 (full quad).
 */

const EVENT_ACCENTS = {
    move: [56, 217, 255],
    down: [255, 59, 141],
    up: [255, 179, 71],
    over: [52, 211, 153],
    out: [251, 113, 133],
    click: [168, 85, 247],
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 12.2;
        controller.tilt = -6;
        controller.pan = 0;
        controller.centerX = -0.32;
        controller.centerY = 0.12;
        controller.speedDistance = 0.2;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/pisa.hdr', 4000);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 2200);
        view.skybox.blur = 0.85;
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

        const {spriteSheets, items, pulses, scaleWeights} = createSampleSpriteSheet3D(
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
                    const nextP = p * 0.88;
                    pulses[i] = nextP < 0.002 ? 0 : nextP;
                    const item = items[i];
                    const scale = 1.0 + pulses[i] * scaleWeights[i];
                    item.spriteSheet.setScale(scale, scale, scale);
                    const acc = item.accent;
                    item.spriteSheet.material.tint.setColorByRGBA(acc[0], acc[1], acc[2], pulses[i] * 0.72);
                }
            }
        });

        renderTestPane(redGPUContext, spriteSheets, eventState);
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
        new RedGPU.Primitive.Sphere(redGPUContext, 0.09, 16, 16, 16),
        markerMat
    );
    marker.setPosition(0, -100, 0);
    scene.addChild(marker);
    return marker;
};

const createMinimalLabel = (redGPUContext, prefix, title, worldSize) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<span style="display:inline-block;text-shadow:0 2px 10px rgba(0,0,0,0.75);">` +
        `<span style="color:rgba(255,255,255,0.58);font-weight:500;">${prefix}</span> ` +
        `<span style="color:#ffffff;font-weight:700;">${title}</span>` +
        `</span>`;
    label.fontSize = 42;
    label.lineHeight = 1.2;
    label.padding = '4px 10px';
    label.worldSize = worldSize;
    label.useBillboard = true;
    return label;
};

const createRowLabel = (redGPUContext, prefix, title, worldSize) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<div style="min-width:290px;text-align:right;line-height:1.18;text-shadow:0 2px 10px rgba(0,0,0,0.75);">` +
        `<div style="color:rgba(255,255,255,0.62);font-size:32px;font-weight:500;">${prefix}</div>` +
        `<div style="color:#ffffff;font-size:46px;font-weight:700;">${title}</div>` +
        `</div>`;
    label.fontSize = 46;
    label.lineHeight = 1.18;
    label.padding = '4px 10px';
    label.worldSize = worldSize;
    label.useBillboard = true;
    return label;
};

const createSampleSpriteSheet3D = (redGPUContext, scene, eventState, hitMarker) => {
    const spriteSheetInfo = new RedGPU.Display.SpriteSheetInfo(
        redGPUContext,
        '../../../../assets/spriteSheet/spriteSheet.png',
        5, 3, {frameRate: 24}
    );
    const eventTypes = Object.values(RedGPU.Picking.PICKING_EVENT_TYPE);
    const rowDefs = [
        {key: 'Cutoff05', prefix: 'pickingAlphaCutoff', title: '0.5', y: 1.12, pickingAlphaCutoff: 0.5},
        {key: 'Cutoff0', prefix: 'pickingAlphaCutoff', title: '0', y: -1.12, pickingAlphaCutoff: 0},
    ];

    const totalCount = rowDefs.length * eventTypes.length;
    const spriteSheets = [];
    const items = [];
    const pulses = new Float32Array(totalCount);
    const scaleWeights = new Float32Array(totalCount);

    const spacingX = 1.95;
    const startX = -((eventTypes.length - 1) * spacingX) / 2;
    const rowLabelX = startX - 2.55;

    // [KO] 상단 열 헤더 라벨 (on move ~ on click)
    // [EN] Top column header labels (on move ~ on click)
    eventTypes.forEach((eventName, col) => {
        const header = createMinimalLabel(redGPUContext, 'on', eventName, 0.36);
        header.setPosition(startX + col * spacingX, 2.38, 0);
        scene.addChild(header);
    });

    // [KO] 2행(pickingAlphaCutoff 0.5 vs 0) x 6열(피킹 이벤트) 비교 그리드 생성
    // [EN] Build 2-row (pickingAlphaCutoff 0.5 vs 0) x 6-column (picking events) comparison grid
    let itemIndex = 0;
    rowDefs.forEach(({key, prefix, title, y, pickingAlphaCutoff}) => {
        const rowLabel = createRowLabel(redGPUContext, prefix, title, 0.72);
        rowLabel.setPosition(rowLabelX, y, 0);
        scene.addChild(rowLabel);

        eventTypes.forEach((eventName, col) => {
            const idx = itemIndex++;
            const x = startX + col * spacingX;
            const accent = EVENT_ACCENTS[eventName] || [120, 180, 255];

            const isPressEvent = eventName === 'click' || eventName === 'down' || eventName === 'up';
            const pulseStrength = isPressEvent ? 1.0 : (eventName === 'move' ? 0.35 : 0.55);
            scaleWeights[idx] = isPressEvent ? 0.16 : 0.0;

            const spriteSheet = new RedGPU.Display.SpriteSheet3D(redGPUContext, spriteSheetInfo);
            spriteSheet.name = `SpriteSheet3D_${key}_${eventName}`;
            spriteSheet.primitiveState.cullMode = 'none';
            spriteSheet.worldSize = 1.65;
            spriteSheet.pixelSize = 96;
            spriteSheet.setPosition(x, y, 0);
            spriteSheet.material.pickingAlphaCutoff = pickingAlphaCutoff;
            spriteSheet.material.useTint = true;
            spriteSheet.material.tint.setColorByRGBA(accent[0], accent[1], accent[2], 0);
            scene.addChild(spriteSheet);

            spriteSheets.push(spriteSheet);
            items.push({spriteSheet, accent});

            spriteSheet.addListener(eventName, (e) => {
                pulses[idx] = pulseStrength;
                hitMarker.setPosition(e.point[0], e.point[1], e.point[2] + 0.08);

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
    });

    return {spriteSheets, items, pulses, scaleWeights};
};

const renderTestPane = (redGPUContext, spriteSheets, eventState) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const target = spriteSheets[0];
            const playbackState = {playing: true};
            const updateAll = (key, value) => {
                spriteSheets.forEach((spriteSheet) => {
                    spriteSheet[key] = value;
                });
            };

            const spriteSheetFolder = pane.addFolder({title: 'SpriteSheet3D', expanded: true});
            spriteSheetFolder.addBinding(playbackState, 'playing').on('change', (evt) => {
                spriteSheets.forEach((spriteSheet) => {
                    if (evt.value) spriteSheet.play();
                    else spriteSheet.pause();
                });
            });
            spriteSheetFolder.addBinding(target, 'frameRate', {min: 1, max: 60, step: 1}).on('change', (evt) => {
                updateAll('frameRate', evt.value);
            });
            spriteSheetFolder.addBinding(target, 'useBillboard').on('change', (evt) => {
                updateAll('useBillboard', evt.value);
            });
            spriteSheetFolder.addBinding(target, 'usePixelSize').on('change', (evt) => {
                updateAll('usePixelSize', evt.value);
                updateUIState();
            });
            const pixelSizeBinding = spriteSheetFolder.addBinding(target, 'pixelSize', {
                min: 16,
                max: 256,
                step: 1
            }).on('change', (evt) => {
                updateAll('pixelSize', evt.value);
            });
            const worldSizeBinding = spriteSheetFolder.addBinding(target, 'worldSize', {
                min: 0.1,
                max: 5,
                step: 0.01
            }).on('change', (evt) => {
                updateAll('worldSize', evt.value);
            });

            const updateUIState = () => {
                const isPixel = target.usePixelSize;
                pixelSizeBinding.disabled = !isPixel;
                worldSizeBinding.disabled = isPixel;
                pixelSizeBinding.refresh();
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
