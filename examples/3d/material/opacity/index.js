import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Material Opacity 예제
 * [EN] Material Opacity Example
 *
 * [KO] 밝은 스튜디오 환경에서 3D 코어 재질 4종(ColorMaterial, BitmapMaterial, PhongMaterial, PBRMaterial)의 불투명도(1.00 → 0.75 → 0.50 → 0.25)에 따라 내부 불투명 코어가 비쳐 보이는 투과 효과를 비교 시연합니다.
 * [EN] Demonstrates stepped material opacity (1.00 → 0.75 → 0.50 → 0.25) across 4 core 3D materials (ColorMaterial, BitmapMaterial, PhongMaterial, PBRMaterial) by revealing opaque inner cores in a bright studio setting.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const createLabel = (redGPUContext, text, x, y, color = '#1e293b', worldSize = 0.46) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text = text;
    label.fontSize = 36;
    label.worldSize = worldSize;
    label.color = color;
    label.setPosition(x, y, 0.05);
    return label;
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 13.6;
        controller.tilt = -6;
        controller.pan = 0;
        controller.centerX = -0.35;
        controller.centerY = 0.05;
        controller.speedDistance = 0.25;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/neutral.37290948.hdr', 24000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 20000);
        view.skybox.blur = 0.9;
        redGPUContext.addView(view);

        // [KO] 밝은 스튜디오 환경에 맞춘 3점 조명
        // [EN] 3-point studio lighting balanced for bright neutral backdrop
        const hemiLight = new RedGPU.Light.HemisphereLight('#ffffff', '#94a3b8', 16000);
        scene.lightManager.hemisphereLight = hemiLight;

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.color.setColorByHEX('#ffffff');
        directionalLight.lux = 56000;
        directionalLight.elevation = 52;
        directionalLight.azimuth = 38;
        scene.lightManager.addDirectionalLight(directionalLight);

        const rimLight = new RedGPU.Light.PointLight();
        rimLight.setPosition(-8, 5, -5);
        rimLight.color.setColorByHEX('#93c5fd');
        rimLight.radius = 32;
        rimLight.intensity = 28;
        scene.lightManager.addPointLight(rimLight);

        const gridTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/UV_Grid_Sm.jpg');

        // [KO] 각 반투명 외피 내부에 배치할 고대비 불투명 코어 (1.00에서 완전 차폐 → 0.25에서 선명 노출)
        // [EN] High-contrast opaque inner cores (fully occluded at 1.00 → clearly visible at 0.25)
        const coreBoxGeo = new RedGPU.Primitive.Box(redGPUContext, 0.64, 0.64, 0.64, 2, 2, 2);
        const coreMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        coreMaterial.baseColorFactor = [0.12, 0.16, 0.24, 1.0];
        coreMaterial.metallicFactor = 0.85;
        coreMaterial.roughnessFactor = 0.22;

        const opacitySteps = [1.0, 0.75, 0.5, 0.25];
        const colGap = 2.45;
        const rowGap = 2.15;
        const startX = -((opacitySteps.length - 1) * colGap) / 2;

        // [KO] 상단 Opacity 단계 열 헤더 (1.00 → 0.25)
        // [EN] Top opacity step column headers (1.00 → 0.25)
        const columnLabels = opacitySteps.map((step, colIdx) => {
            const x = startX + colIdx * colGap;
            const label = createLabel(redGPUContext, step.toFixed(2), x, 4.45, '#0f172a', 0.46);
            scene.addChild(label);
            return label;
        });

        const rowDefs = [
            {
                key: 'ColorMaterial',
                geo: new RedGPU.Primitive.RoundedBox(redGPUContext, 1.36, 1.36, 1.36, 0.24, 6),
                createMaterial: (opacity) => {
                    const mat = new RedGPU.Material.ColorMaterial(redGPUContext, '#f43f5e');
                    mat.transparent = true;
                    mat.opacity = opacity;
                    return mat;
                },
            },
            {
                key: 'BitmapMaterial',
                geo: new RedGPU.Primitive.Sphere(redGPUContext, 0.84, 32, 32),
                createMaterial: (opacity) => {
                    const mat = new RedGPU.Material.BitmapMaterial(redGPUContext, gridTexture);
                    mat.transparent = true;
                    mat.opacity = opacity;
                    return mat;
                },
            },
            {
                key: 'PhongMaterial',
                geo: new RedGPU.Primitive.Cylinder(redGPUContext, 0.72, 0.72, 1.36, 36, 2),
                createMaterial: (opacity) => {
                    const mat = new RedGPU.Material.PhongMaterial(redGPUContext);
                    mat.color.setColorByHEX('#0284c7');
                    mat.shininess = 72;
                    mat.specularStrength = 2.2;
                    mat.transparent = true;
                    mat.opacity = opacity;
                    return mat;
                },
            },
            {
                key: 'PBRMaterial',
                geo: new RedGPU.Primitive.Sphere(redGPUContext, 0.84, 36, 36),
                createMaterial: (opacity) => {
                    const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
                    mat.baseColorFactor = [0.46, 0.36, 0.96, 1.0];
                    mat.metallicFactor = 0.2;
                    mat.roughnessFactor = 0.14;
                    mat.alphaBlend = 2;
                    mat.transparent = true;
                    mat.opacity = opacity;
                    return mat;
                },
            },
        ];

        const outerMeshes = [];
        const coreMeshes = [];
        const columnMaterials = opacitySteps.map(() => []);

        rowDefs.forEach((rowDef, rowIdx) => {
            const y = ((rowDefs.length - 1) / 2 - rowIdx) * rowGap;

            scene.addChild(createLabel(redGPUContext, rowDef.key, startX - 2.65, y, '#1e293b', 0.44));

            opacitySteps.forEach((baseOpacity, colIdx) => {
                const x = startX + colIdx * colGap;

                // [KO] 불투명 내부 코어 + 반투명 외부 쉘
                // [EN] Opaque inner core + translucent outer shell
                const coreMesh = new RedGPU.Display.Mesh(redGPUContext, coreBoxGeo, coreMaterial);
                coreMesh.setPosition(x, y, 0);
                coreMesh.rotationX = 35;
                coreMesh.rotationY = 45;
                scene.addChild(coreMesh);
                coreMeshes.push(coreMesh);

                const material = rowDef.createMaterial(baseOpacity);
                const outerMesh = new RedGPU.Display.Mesh(redGPUContext, rowDef.geo, material);
                outerMesh.setPosition(x, y, 0);
                scene.addChild(outerMesh);
                outerMeshes.push(outerMesh);

                columnMaterials[colIdx].push(material);
            });
        });

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaSec = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            if (deltaSec > 0) {
                const outerRot = 20 * deltaSec;
                const coreRot = -36 * deltaSec;
                for (let i = 0; i < outerMeshes.length; i++) {
                    outerMeshes[i].rotationY += outerRot;
                    coreMeshes[i].rotationY += coreRot;
                    coreMeshes[i].rotationX += outerRot * 0.6;
                }
            }
        });

        renderTestPane(redGPUContext, opacitySteps, columnMaterials, columnLabels);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, defaultSteps, columnMaterials, columnLabels) => {
    const state = {
        col1: defaultSteps[0],
        col2: defaultSteps[1],
        col3: defaultSteps[2],
        col4: defaultSteps[3],
    };

    const keys = ['col1', 'col2', 'col3', 'col4'];
    const lastLabelUpdate = [0, 0, 0, 0];

    const applyColumnOpacity = (colIdx, value, forceLabel = false) => {
        const list = columnMaterials[colIdx];
        for (let i = 0; i < list.length; i++) {
            list[i].opacity = value;
        }
        const now = performance.now();
        if (forceLabel || now - lastLabelUpdate[colIdx] >= 60) {
            const nextText = value.toFixed(2);
            if (columnLabels[colIdx].text !== nextText) {
                columnLabels[colIdx].text = nextText;
            }
            lastLabelUpdate[colIdx] = now;
        }
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'material.opacity', expanded: true});
            keys.forEach((key, colIdx) => {
                folder.addBinding(state, key, {
                    label: `Column ${colIdx + 1}`,
                    min: 0,
                    max: 1,
                    step: 0.01,
                }).on('change', (ev) => {
                    applyColumnOpacity(colIdx, ev.value, ev.last);
                });
            });

            pane.addButton({title: 'Reset All'}).on('click', () => {
                keys.forEach((key, colIdx) => {
                    state[key] = defaultSteps[colIdx];
                    applyColumnOpacity(colIdx, defaultSteps[colIdx], true);
                });
                pane.refresh();
            });
        }
    });
};
