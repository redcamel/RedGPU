import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Sprite3D Mouse Event (Alpha vs Opaque) 비교 예제
 * [EN] Sprite3D Mouse Event (Alpha vs Opaque) Comparison example
 *
 * [KO] 알파 투명 영역이 있는 Sprite3D(crystal_badge.webp)와 불투명 사각 Sprite3D(crate.png)에서 6종 마우스 피킹 이벤트(MOVE, DOWN, UP, OVER, OUT, CLICK) 반응을 비교 시연합니다.
 * [EN] Compares 6 mouse picking events (MOVE, DOWN, UP, OVER, OUT, CLICK) between alpha-cutout Sprite3D (crystal_badge.webp) and opaque rectangular Sprite3D (crate.png).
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
        controller.distance = 11.8;
        controller.tilt = -6;
        controller.pan = 0;
        controller.centerX = -0.35;
        controller.centerY = 0.08;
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

        const {
            sprites,
            items,
            pulses,
            scaleWeights
        } = createComparisonGrid(redGPUContext, scene, eventState, hitMarker);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
            for (let i = 0; i < items.length; i++) {
                const p = pulses[i];
                if (p > 0.001) {
                    const nextP = p * 0.88;
                    pulses[i] = nextP < 0.002 ? 0 : nextP;
                    const item = items[i];
                    const scale = 1.0 + pulses[i] * scaleWeights[i];
                    item.sprite.setScale(scale, scale, scale);
                    const acc = item.accent;
                    item.material.tint.setColorByRGBA(acc[0], acc[1], acc[2], pulses[i] * 0.72);
                }
            }
        });

        renderTestPane(redGPUContext, sprites, eventState);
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

const createComparisonGrid = (redGPUContext, scene, eventState, hitMarker) => {
    const alphaTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../../assets/2d/crystal_badge.webp');
    const opaqueTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../../assets/texture/crate.png');
    const eventTypes = Object.values(RedGPU.Picking.PICKING_EVENT_TYPE);

    const rowDefs = [
        {
            key: 'Cutoff05',
            prefix: 'pickingAlphaCutoff',
            title: '0.5',
            texture: alphaTexture,
            y: 1.65,
            worldSize: 1.32,
            pickingAlphaCutoff: 0.5
        },
        {
            key: 'Cutoff0',
            prefix: 'pickingAlphaCutoff',
            title: '0',
            texture: alphaTexture,
            y: 0.0,
            worldSize: 1.32,
            pickingAlphaCutoff: 0
        },
        {
            key: 'Opaque',
            prefix: 'Opaque',
            title: 'Rect',
            texture: opaqueTexture,
            y: -1.65,
            worldSize: 1.16,
            pickingAlphaCutoff: 0
        },
    ];

    const totalCount = rowDefs.length * eventTypes.length;
    const sprites = [];
    const items = [];
    const pulses = new Float32Array(totalCount);
    const scaleWeights = new Float32Array(totalCount);

    const spacingX = 1.85;
    const startX = -((eventTypes.length - 1) * spacingX) / 2;
    const rowLabelX = startX - 2.45;

    // [KO] 상단 열 헤더 라벨 (on move ~ on click)
    // [EN] Top column header labels (on move ~ on click)
    eventTypes.forEach((eventName, col) => {
        const header = createMinimalLabel(redGPUContext, 'on', eventName, 0.36);
        header.setPosition(startX + col * spacingX, 2.75, 0);
        scene.addChild(header);
    });

    // [KO] 3행(pickingAlphaCutoff 0.5 / 0 / Opaque) x 6열(피킹 이벤트) 비교 그리드 생성
    // [EN] Build 3-row (pickingAlphaCutoff 0.5 / 0 / Opaque) x 6-column (picking events) comparison grid
    let itemIndex = 0;
    rowDefs.forEach(({key, prefix, title, texture, y, worldSize, pickingAlphaCutoff}) => {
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

            const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);
            material.pickingAlphaCutoff = pickingAlphaCutoff;
            material.useTint = true;
            material.tint.setColorByRGBA(accent[0], accent[1], accent[2], 0);

            const sprite3D = new RedGPU.Display.Sprite3D(redGPUContext, material);
            sprite3D.name = `Sprite3D_${key}_${eventName}`;
            sprite3D.worldSize = worldSize;
            sprite3D.pixelSize = 84;
            sprite3D.setPosition(x, y, 0);
            scene.addChild(sprite3D);

            sprites.push(sprite3D);
            items.push({sprite: sprite3D, material, accent});

            sprite3D.addListener(eventName, (e) => {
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

    return {sprites, items, pulses, scaleWeights};
};

const renderTestPane = (redGPUContext, sprites, eventState) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const target = sprites[0];
            const updateAll = (key, value) => {
                sprites.forEach((sprite) => {
                    sprite[key] = value;
                });
            };

            const spriteFolder = pane.addFolder({title: 'Sprite3D', expanded: true});
            spriteFolder.addBinding(target, 'useBillboard').on('change', (evt) => {
                updateAll('useBillboard', evt.value);
            });
            spriteFolder.addBinding(target, 'usePixelSize').on('change', (evt) => {
                updateAll('usePixelSize', evt.value);
                updateUIState();
            });
            const pixelSizeBinding = spriteFolder.addBinding(target, 'pixelSize', {
                min: 16,
                max: 256,
                step: 1
            }).on('change', (evt) => {
                updateAll('pixelSize', evt.value);
            });
            const worldSizeBinding = spriteFolder.addBinding(target, 'worldSize', {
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
