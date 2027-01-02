import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Line3D (Linear) 예제
 * [EN] Line3D (Linear) example
 *
 * [KO] Line3D를 사용하여 3D 공간에 직선을 그리는 방법을 보여줍니다.
 * [EN] Demonstrates how to draw straight lines in 3D space using Line3D.
 */

const canvas = document.createElement("canvas");
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 28;
        controller.tilt = -26;
        controller.centerY = 1.8;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.85;
        view.skybox = skybox;
        redGPUContext.addView(view);

        // [KO] 앞줄: 무지개 정점 밀도 비교(25 / 35 히어로 / 10), 뒷줄: 단색 4종 비교
        // [EN] Front row: rainbow point-density comparison (25 / 35 hero / 10), back row: 4 solid baseColor samples
        createSampleLine3D("custom pointColor", view, 35, 0, 5.5, "#ffffff", true, 1.05);
        createSampleLine3D("custom pointColor", view, 25, -10.5, 5.5, "#ffffff", true, 0.85);
        createSampleLine3D("custom pointColor", view, 10, 10.5, 5.5, "#ffffff", true, 0.85);
        createSampleLine3D("baseColor = '#ffffff'", view, 35, -12, -5.5, "#ffffff", false, 0.78);
        createSampleLine3D("baseColor = '#ff5252'", view, 35, -4, -5.5, "#ff5252", false, 0.78);
        createSampleLine3D("baseColor = '#4ade80'", view, 35, 4, -5.5, "#4ade80", false, 0.78);
        createSampleLine3D("baseColor = '#38bdf8'", view, 35, 12, -5.5, "#38bdf8", false, 0.78);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });
        renderTestPane(redGPUContext, view, skybox);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

function createSampleLine3D(title, view, pointsPerLayer, posX, posZ, baseColor, useRainbowColor = false, scale = 1.0) {
    const {scene, redGPUContext} = view;

    const layers = 7;
    const radiusBase = 3.2 * scale;
    const heightBase = 2.0 * scale;

    // [KO] 다중 색상 레이어로 직선 포인트 추가
    // [EN] Add linear line points across multiple colored layers
    for (let layer = 0; layer < layers; layer++) {
        const line3D = new RedGPU.Display.Line3D(
            redGPUContext,
            RedGPU.Display.LINE_TYPE.LINEAR,
            baseColor
        );

        if (layer === 0) {
            const label = new RedGPU.Display.TextField3D(redGPUContext);
            label.text = `${title}<br/><span style="color:rgba(255,255,255,0.68)">point num : ${pointsPerLayer}</span>`;
            label.fontSize = 34;
            label.color = baseColor;
            label.useBillboard = true;
            label.y = 1.2 * scale;
            line3D.addChild(label);
        }

        const radius = radiusBase + layer * 0.32 * scale;
        const height = radiusBase + heightBase * ((radius - radiusBase) / radiusBase);
        const color = rainbowHex(layer / (layers - 1));

        for (let i = 0; i <= pointsPerLayer; i++) {
            const t = (i / pointsPerLayer) * Math.PI;
            const x = Math.cos(t) * radius;
            const y = Math.sin(t) * height;
            const z = (Math.sin(t * 2) * 1.1 + (t - Math.PI * 0.5) * 0.55) * scale;

            line3D.addPoint(x, y, z, useRainbowColor ? color : baseColor);
        }

        line3D.x = posX;
        line3D.z = posZ;

        scene.addChild(line3D);
    }
}

function rainbowHex(t) {
    const r = Math.floor(255 * Math.abs(Math.sin(Math.PI * t)));
    const g = Math.floor(255 * Math.abs(Math.sin(Math.PI * t + (2 * Math.PI) / 3)));
    const b = Math.floor(255 * Math.abs(Math.sin(Math.PI * t + (4 * Math.PI) / 3)));
    return RedGPU.Color.convertRgbToHex(r, g, b);
}

const renderTestPane = (redGPUContext, view, skybox) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const options = {
                showBackground: true,
                showDebugPoints: false,
                opacity: 1.0
            };

            const lineObjects = view.scene.children.filter(
                (child) => child instanceof RedGPU.Display.Line3D
            );

            // [KO] 디버그 포인트 마커 생성
            // [EN] Create debug point markers
            const debugPoints = [];
            const debugGeometry = new RedGPU.Primitive.Box(redGPUContext, 0.06, 0.06, 0.06);
            const debugMaterial = new RedGPU.Material.ColorMaterial(redGPUContext, "#FF5733");

            for (let i = 0; i < lineObjects.length; i++) {
                const line3D = lineObjects[i];
                const points = line3D.originalPoints;
                for (let j = 0; j < points.length; j++) {
                    const debugMesh = new RedGPU.Display.Mesh(redGPUContext, debugGeometry, debugMaterial);
                    debugMesh.setPosition(...points[j].linePoint.position);
                    debugMesh.setScale(0);
                    line3D.addChild(debugMesh);
                    debugPoints.push(debugMesh);
                }
            }

            const updateDebugVisible = () => {
                const scale = options.showDebugPoints ? 1 : 0;
                for (let i = 0; i < debugPoints.length; i++) {
                    debugPoints[i].setScale(scale);
                }
            };

            const debugFolder = pane.addFolder({title: "Debug Options"});
            debugFolder.addBinding(options, "showBackground")
                .on("change", (ev) => {
                    view.skybox = ev.value ? skybox : null;
                });
            debugFolder.addBinding(options, "showDebugPoints")
                .on("change", updateDebugVisible);

            const parameterFolder = pane.addFolder({title: "Line Parameters"});
            parameterFolder.addBinding(options, "opacity", {min: 0.1, max: 1.0, step: 0.05})
                .on("change", (ev) => {
                    for (let i = 0; i < lineObjects.length; i++) {
                        lineObjects[i].material.opacity = ev.value;
                    }
                });
        }
    });
};
