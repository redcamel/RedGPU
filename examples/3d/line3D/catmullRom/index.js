import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Line3D (Catmull-Rom) 예제
 * [EN] Line3D (Catmull-Rom) example
 *
 * [KO] Line3D를 사용하여 Catmull-Rom 스플라인을 그리는 방법을 보여줍니다.
 * [EN] Demonstrates how to draw Catmull-Rom splines using Line3D.
 */

const canvas = document.createElement("canvas");
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 29;
        controller.tilt = -25;
        controller.centerY = 2.8;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.85;
        view.skybox = skybox;
        redGPUContext.addView(view);

        // [KO] 앞줄: 무지개 제어점 밀도 비교(10 / 16 히어로 / 5), 뒷줄: 단색 4종 수직 3D 헬릭스 타워
        // [EN] Front row: rainbow point-density comparison (10 / 16 hero / 5), back row: 4 solid vertical 3D helix towers
        createSampleLine3D("custom pointColor", view, 16, 0, 5.0, "#ffffff", true, 1.08);
        createSampleLine3D("custom pointColor", view, 10, -9.0, 5.0, "#ffffff", true, 0.88);
        createSampleLine3D("custom pointColor", view, 5, 9.0, 5.0, "#ffffff", true, 0.88);
        createSampleLine3D("baseColor = '#ffffff'", view, 12, -10.5, -5.0, "#ffffff", false, 0.8);
        createSampleLine3D("baseColor = '#ff5252'", view, 12, -3.5, -5.0, "#ff5252", false, 0.8);
        createSampleLine3D("baseColor = '#4ade80'", view, 12, 3.5, -5.0, "#4ade80", false, 0.8);
        createSampleLine3D("baseColor = '#38bdf8'", view, 12, 10.5, -5.0, "#38bdf8", false, 0.8);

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

    const line3D = new RedGPU.Display.Line3D(
        redGPUContext,
        RedGPU.Display.LINE_TYPE.CATMULL_ROM,
        baseColor
    );

    const height = 5.6 * scale;
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text = `${title}<br/><span style="color:rgba(255,255,255,0.68)">point num : ${pointsPerLayer}</span>`;
    label.fontSize = 34;
    label.color = baseColor;
    label.useBillboard = true;
    label.y = height + 1.0;
    line3D.addChild(label);

    // [KO] CATMULL_ROM은 별도 탄젠트 핸들 없이 3D 제어점만으로 수직 나선 스플라인을 생성
    // [EN] CATMULL_ROM builds a vertical 3D helix spline directly from control points without tangent handles
    const turns = 2.25;
    for (let i = 0; i <= pointsPerLayer; i++) {
        const t = i / pointsPerLayer;
        const angle = Math.PI * 2 * turns * t;
        const radius = (2.8 - t * 1.1) * scale;
        const x = Math.cos(angle) * radius;
        const y = 0.5 + t * height;
        const z = Math.sin(angle) * radius;

        const pointColor = useRainbowColor ? rainbowHex(t) : baseColor;
        line3D.addPoint(x, y, z, pointColor, 1);
    }

    line3D.x = posX;
    line3D.z = posZ;

    scene.addChild(line3D);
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
            const lineObjects = view.scene.children.filter(
                (child) => child instanceof RedGPU.Display.Line3D
            );
            const firstLine = lineObjects[0];
            const options = {
                showBackground: true,
                showDebugPoints: false,
                tension: firstLine.tension,
                tolerance: firstLine.tolerance,
                distance: firstLine.distance,
                opacity: 1.0
            };

            // [KO] Catmull-Rom 제어점 디버그 마커 생성 (In/Out 핸들 없음)
            // [EN] Create debug markers for Catmull-Rom control points (no In/Out handles)
            const debugPoints = [];
            const debugGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.22);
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
            parameterFolder.addBinding(options, "tension", {min: 0.0, max: 3.0, step: 0.1})
                .on("change", (ev) => {
                    for (let i = 0; i < lineObjects.length; i++) {
                        lineObjects[i].tension = ev.value;
                    }
                });
            parameterFolder.addBinding(options, "tolerance", {min: 0.001, max: 1.0, step: 0.001})
                .on("change", (ev) => {
                    for (let i = 0; i < lineObjects.length; i++) {
                        lineObjects[i].tolerance = ev.value;
                    }
                });
            parameterFolder.addBinding(options, "distance", {min: 0.001, max: 1.0, step: 0.001})
                .on("change", (ev) => {
                    for (let i = 0; i < lineObjects.length; i++) {
                        lineObjects[i].distance = ev.value;
                    }
                });
            parameterFolder.addBinding(options, "opacity", {min: 0.1, max: 1.0, step: 0.05})
                .on("change", (ev) => {
                    for (let i = 0; i < lineObjects.length; i++) {
                        lineObjects[i].material.opacity = ev.value;
                    }
                });
        }
    });
};
