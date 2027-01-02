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
        controller.distance = 30;


        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.85;
        view.skybox = skybox;
        view.grid = true;
        redGPUContext.addView(view);

        const gap = 10;
        createSampleLine3D("basicColor = '#ffffff'", view, 10, -gap, -gap, "#ffffff");
        createSampleLine3D("basicColor = '#ff0000'", view, 10, -gap, gap, "#ff0000");
        createSampleLine3D("basicColor = '#00ff00'", view, 10, gap, -gap, "#00ff00");
        createSampleLine3D("basicColor = '#0000ff'", view, 10, gap, gap, "#0000ff");
        createSampleLine3D("custom pointColor", view, 10, 0, 0, "#ffffff", true);
        createSampleLine3D("custom pointColor", view, 5, -gap * 2, 0, "#ffffff", true);
        createSampleLine3D("custom pointColor", view, 3, gap * 2, 0, "#ffffff", true);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });
        renderTestPane(redGPUContext, view, skybox);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

function createSampleLine3D(title, view, pointsPerLayer, posX, posZ, baseColor, useRainbowColor = false) {
    const {scene, redGPUContext} = view;
    posZ -= 4
    const line3D = new RedGPU.Display.Line3D(
        redGPUContext,
        RedGPU.Display.LINE_TYPE.BEZIER,
        baseColor
    );
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text = `${title}<br/><span style="color:#dc631d">point num: ${pointsPerLayer}</span>`;
    label.fontSize = 42;
    label.color = baseColor
    label.useBillboard = true;
    label.z = 4
    line3D.addChild(label);

    function generatePoints(pointsPerLayer) {
        const controlPoints = [];
        const radius = 5;
        const step = (Math.PI * 2) / pointsPerLayer;

        for (let i = 0; i < pointsPerLayer; i++) {
            const angle = step * i;

            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            const z = Math.sin(angle / 2) * radius;

            const inX = x - Math.cos(angle - step / 3) * 1.5;
            const inY = y - Math.sin(angle - step / 3) * 1.5;
            const inZ = z - Math.sin((angle - step / 3) / 2) * 1.2;

            const outX = x + Math.cos(angle + step / 3) * 1.5;
            const outY = y + Math.sin(angle + step / 3) * 1.5;
            const outZ = z + Math.sin((angle + step / 3) / 2) * 1.2;

            controlPoints.push({x, y, z, inX, inY, inZ, outX, outY, outZ});
        }

        return controlPoints;
    }

    const controlPoints = generatePoints(pointsPerLayer);
    // [KO] 제어점 기반 Bezier 곡선 생성
    // [EN] Build Bezier curve from control points
    controlPoints.forEach((point, idx) => {
        const pointColor = useRainbowColor ? rainbowHex(idx / (controlPoints.length - 1)) : baseColor;
        line3D.addPoint(
            point.x, point.y, point.z,
            pointColor, 1,
            point.inX, point.inY, point.inZ,
            point.outX, point.outY, point.outZ
        );
    });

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
            const debugOptions = {
                showBackground: true,
                showDebugPoints: false,
                tolerance: redGPUContext.viewList[0].scene.children[0].tolerance,
                distance: redGPUContext.viewList[0].scene.children[0].distance
            };

            const lineObjects = [];
            redGPUContext.viewList[0].scene.children.forEach((child) => {
                lineObjects.push(child);
            });
            // [KO] 제어점 및 핸들 디버그 마커 생성
            // [EN] Create debug markers for control points and handles
            const debugPoints = []
            const debugGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.2)
            const debugGeometryInOut = new RedGPU.Primitive.Box(redGPUContext, 0.1, 0.1, 0.1)
            const debugMaterial = new RedGPU.Material.ColorMaterial(redGPUContext, "#FF5733")
            const debugMaterialIn = new RedGPU.Material.ColorMaterial(redGPUContext, "#FF5733")
            const debugMaterialOut = new RedGPU.Material.ColorMaterial(redGPUContext, "#3399ff")
            lineObjects.forEach((line3D) => {
                line3D.originalPoints.forEach((point) => {
                    if (point instanceof RedGPU.Display.TextField3D) return;

                    const debugMesh = new RedGPU.Display.Mesh(
                        redGPUContext,
                        debugGeometry,
                        debugMaterial
                    );

                    debugMesh.setPosition(...point.linePoint.position);
                    debugMesh.setScale(0);
                    line3D.addChild(debugMesh);
                    debugPoints.push(debugMesh);

                    {
                        const debugMeshIn = new RedGPU.Display.Mesh(
                            redGPUContext,
                            debugGeometryInOut,
                            debugMaterialIn
                        );

                        debugMeshIn.setPosition(...point.inLinePoint.position);
                        debugMeshIn.setScale(0);
                        line3D.addChild(debugMeshIn);
                        debugPoints.push(debugMeshIn);

                        const subLine = new RedGPU.Display.Line3D(
                            redGPUContext,
                            RedGPU.Display.LINE_TYPE.LINEAR,
                            '#888'
                        );

                        subLine.addPoint(...point.linePoint.position)
                        subLine.addPoint(...point.inLinePoint.position)
                        line3D.addChild(subLine);
                        debugPoints.push(subLine);
                    }

                    {
                        const debugMeshOut = new RedGPU.Display.Mesh(
                            redGPUContext,
                            debugGeometryInOut,
                            debugMaterialOut
                        );

                        debugMeshOut.setPosition(...point.outLinePoint.position);
                        debugMeshOut.setScale(0);
                        line3D.addChild(debugMeshOut);
                        debugPoints.push(debugMeshOut);

                        const subLine = new RedGPU.Display.Line3D(
                            redGPUContext,
                            RedGPU.Display.LINE_TYPE.LINEAR,
                            '#888'
                        );

                        subLine.addPoint(...point.linePoint.position)
                        subLine.addPoint(...point.outLinePoint.position)
                        line3D.addChild(subLine);
                        debugPoints.push(subLine);
                    }
                });
            });
            const debugFolder = pane.addFolder({title: "Debug Options"});
            debugFolder.addBinding(debugOptions, "showBackground")
                .on("change", (ev) => {
                    view.skybox = ev.value ? skybox : null;
                });
            debugFolder.addBinding(debugOptions, "showDebugPoints")
                .on("change", (ev) => {
                    updateDebugVisible()
                });

            const parameterFolder = pane.addFolder({title: "Line Parameters"});

            parameterFolder.addBinding(debugOptions, "tolerance", {min: 0.0, max: 1, step: 0.001})
                .on("change", (ev) => {
                    lineObjects.forEach((line3D) => {
                        line3D.tolerance = ev.value;
                    });
                });

            parameterFolder.addBinding(debugOptions, "distance", {min: 0.0, max: 1, step: 0.001})
                .on("change", (ev) => {
                    lineObjects.forEach((line3D) => {
                        line3D.distance = ev.value;
                    });
                });
            const updateDebugVisible = () => {
                lineObjects.forEach((line3D) => {
                    debugPoints.forEach((debugPoint) => {
                        if (!(debugPoint instanceof RedGPU.Display.TextField3D)) {
                            debugPoint.setScale(debugOptions.showDebugPoints ? 1 : 0);
                        }
                    });
                });
            }
            updateDebugVisible()
        }
    });
};
