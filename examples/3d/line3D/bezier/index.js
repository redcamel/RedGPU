import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Line3D (Bezier) 예제
 * [EN] Line3D (Bezier) example
 *
 * [KO] Line3D를 사용하여 베지어 곡선을 그리는 방법을 보여줍니다.
 * [EN] Demonstrates how to draw Bezier curves using Line3D.
 */

const canvas = document.createElement("canvas");
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 27;
        controller.tilt = -28;
        controller.centerY = 1.8;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.85;
        view.skybox = skybox;
        redGPUContext.addView(view);

        // [KO] 앞줄: 무지개 제어점 밀도 비교(5 / 10 히어로 / 3), 뒷줄: 단색 4종 비교
        // [EN] Front row: rainbow control-point comparison (5 / 10 hero / 3), back row: 4 solid baseColor samples
        createSampleLine3D("custom pointColor", view, 10, 0, 5.2, "#ffffff", true, 1.05);
        createSampleLine3D("custom pointColor", view, 5, -9.8, 5.2, "#ffffff", true, 0.86);
        createSampleLine3D("custom pointColor", view, 3, 9.8, 5.2, "#ffffff", true, 0.86);
        createSampleLine3D("baseColor = '#ffffff'", view, 10, -11.4, -5.2, "#ffffff", false, 0.78);
        createSampleLine3D("baseColor = '#ff5252'", view, 10, -3.8, -5.2, "#ff5252", false, 0.78);
        createSampleLine3D("baseColor = '#4ade80'", view, 10, 3.8, -5.2, "#4ade80", false, 0.78);
        createSampleLine3D("baseColor = '#38bdf8'", view, 10, 11.4, -5.2, "#38bdf8", false, 0.78);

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
        RedGPU.Display.LINE_TYPE.BEZIER,
        baseColor
    );

    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text = `${title}<br/><span style="color:rgba(255,255,255,0.68)">point num : ${pointsPerLayer}</span>`;
    label.fontSize = 34;
    label.color = baseColor;
    label.useBillboard = true;
    label.y = 3.6 * scale;
    line3D.addChild(label);

    const radius = 3.4 * scale;
    const step = (Math.PI * 2) / pointsPerLayer;
    const handleLen = (radius * step) * 0.36;

    // [KO] 폐루프 3D 제어점 및 접선 기반 In/Out 핸들로 부드러운 Bezier 곡선 생성
    // [EN] Build smooth closed 3D Bezier curve from control points and tangent-aligned In/Out handles
    for (let i = 0; i <= pointsPerLayer; i++) {
        const angle = step * (i % pointsPerLayer);

        const x = Math.cos(angle) * radius;
        const y = (Math.sin(angle * 2) * 1.4 + 2.0) * scale;
        const z = Math.sin(angle) * radius;

        const tx = -Math.sin(angle) * handleLen;
        const ty = Math.cos(angle * 2) * 1.4 * scale * step * 0.7;
        const tz = Math.cos(angle) * handleLen;

        const inX = x - tx;
        const inY = y - ty;
        const inZ = z - tz;

        const outX = x + tx;
        const outY = y + ty;
        const outZ = z + tz;

        const pointColor = useRainbowColor ? rainbowHex(i / pointsPerLayer) : baseColor;
        line3D.addPoint(
            x, y, z,
            pointColor, 1,
            inX, inY, inZ,
            outX, outY, outZ
        );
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
                tolerance: firstLine.tolerance,
                distance: firstLine.distance,
                opacity: 1.0
            };

            // [KO] 제어점 및 In/Out 탄젠트 핸들 디버그 마커 생성
            // [EN] Create debug markers for control points and In/Out tangent handles
            const debugPoints = [];
            const debugGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.2);
            const debugGeometryInOut = new RedGPU.Primitive.Box(redGPUContext, 0.12, 0.12, 0.12);
            const debugMaterial = new RedGPU.Material.ColorMaterial(redGPUContext, "#FF5733");
            const debugMaterialIn = new RedGPU.Material.ColorMaterial(redGPUContext, "#FF5733");
            const debugMaterialOut = new RedGPU.Material.ColorMaterial(redGPUContext, "#3399ff");

            for (let i = 0; i < lineObjects.length; i++) {
                const line3D = lineObjects[i];
                const points = line3D.originalPoints;
                for (let j = 0; j < points.length; j++) {
                    const point = points[j];

                    const debugMesh = new RedGPU.Display.Mesh(redGPUContext, debugGeometry, debugMaterial);
                    debugMesh.setPosition(...point.linePoint.position);
                    debugMesh.setScale(0);
                    line3D.addChild(debugMesh);
                    debugPoints.push(debugMesh);

                    const debugMeshIn = new RedGPU.Display.Mesh(redGPUContext, debugGeometryInOut, debugMaterialIn);
                    debugMeshIn.setPosition(...point.inLinePoint.position);
                    debugMeshIn.setScale(0);
                    line3D.addChild(debugMeshIn);
                    debugPoints.push(debugMeshIn);

                    const subLineIn = new RedGPU.Display.Line3D(redGPUContext, RedGPU.Display.LINE_TYPE.LINEAR, '#aaaaaa');
                    subLineIn.addPoint(...point.linePoint.position);
                    subLineIn.addPoint(...point.inLinePoint.position);
                    subLineIn.setScale(0);
                    line3D.addChild(subLineIn);
                    debugPoints.push(subLineIn);

                    const debugMeshOut = new RedGPU.Display.Mesh(redGPUContext, debugGeometryInOut, debugMaterialOut);
                    debugMeshOut.setPosition(...point.outLinePoint.position);
                    debugMeshOut.setScale(0);
                    line3D.addChild(debugMeshOut);
                    debugPoints.push(debugMeshOut);

                    const subLineOut = new RedGPU.Display.Line3D(redGPUContext, RedGPU.Display.LINE_TYPE.LINEAR, '#aaaaaa');
                    subLineOut.addPoint(...point.linePoint.position);
                    subLineOut.addPoint(...point.outLinePoint.position);
                    subLineOut.setScale(0);
                    line3D.addChild(subLineOut);
                    debugPoints.push(subLineOut);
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
