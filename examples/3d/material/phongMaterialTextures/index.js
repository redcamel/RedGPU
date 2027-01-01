import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] PhongMaterial Textures 예제
 * [EN] PhongMaterial Textures Example
 *
 * [KO] PhongMaterial의 10종 속성(컬러 3종 + 텍스처 7종)을 행과 열에 모두 배치한 10x10 완전 대칭 조합 매트릭스(100종)를 스튜디오 조명 아래 시각화합니다.
 * [EN] Visualizes the complete 10x10 symmetric combination matrix (100 spheres) of 10 PhongMaterial features (3 colors + 7 textures) across both rows and columns under 3-point studio lighting.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const BASE_COLORS = {
    color: '#38bdf8',
    emissiveColor: '#f43f5e',
    specularColor: '#fbbf24',
};

const createTextures = (redGPUContext) => ({
    alpha: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/phongMaterial/test_alphaMap.png'),
    ao: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/phongMaterial/test_aoMap.jpg'),
    diffuse: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/phongMaterial/test_diffuseMap.jpg'),
    displacement: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/phongMaterial/test_displacementMap.jpg'),
    emissive: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/phongMaterial/test_emissiveMap.jpg'),
    normal: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/phongMaterial/test_normalMap.jpg'),
    specular: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/phongMaterial/test_specularMap.jpg'),
});

const formatReadoutHTML = (colKey, rowKey) => {
    const combo = colKey === rowKey ? `${colKey} (only)` : `${colKey} + ${rowKey}`;
    return (
        `<div style="white-space:nowrap;text-align:center;padding:0 16px;font-size:22px;">` +
        `<span style="color:#9ca3af;font-weight:400;">combination </span>` +
        `<span style="color:#ffffff;font-weight:700;">${combo}</span>` +
        `</div>`
    );
};

const createMaterialWithFeatures = (redGPUContext, colKey, rowKey, textures, defaults) => {
    const material = new RedGPU.Material.PhongMaterial(redGPUContext);
    material.shininess = defaults.shininess;
    material.specularStrength = 2.0;
    material.transparent = true;
    material.opacity = 1.0;

    const applyFeature = (type) => {
        if (BASE_COLORS[type]) {
            material[type].setColorByHEX(BASE_COLORS[type]);
            if (type === 'emissiveColor') {
                material.emissiveStrength = 0.75;
            }
            if (type === 'specularColor') {
                material.specularStrength = 3.0;
            }
        }
        if (textures[type]) {
            material[`${type}Texture`] = textures[type];
            if (type === 'displacement') {
                material.displacementScale = defaults.displacementScale;
            }
            if (type === 'alpha') {
                material.cutOff = defaults.cutOff;
            }
        }
    };

    applyFeature(colKey);
    if (rowKey !== colKey) {
        applyFeature(rowKey);
    }

    return material;
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.tilt = -4;
        controller.pan = 0;
        controller.distance = 45.0;
        controller.centerX = -1.2;
        controller.centerY = 0.2;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 24000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 3200);
        view.skybox.blur = 0.92;
        redGPUContext.addView(view);

        // [KO] 100종 대칭 조합의 음영·노멀·스페큘러·변위 차이를 살리는 스튜디오 3점 조명
        // [EN] 3-point studio lighting to highlight shading, normal, specular, and displacement across all 100 combinations
        const hemiLight = new RedGPU.Light.HemisphereLight('#dce8ff', '#3d2e28', 12000);
        scene.lightManager.hemisphereLight = hemiLight;

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.color.setColorByHEX('#fff6eb');
        directionalLight.lux = 52000;
        directionalLight.elevation = 50;
        directionalLight.azimuth = 38;
        scene.lightManager.addDirectionalLight(directionalLight);

        const rimLight = new RedGPU.Light.PointLight();
        rimLight.setPosition(-26, 16, -20);
        rimLight.color.setColorByHEX('#78b4ff');
        rimLight.radius = 120;
        rimLight.intensity = 45;
        scene.lightManager.addPointLight(rimLight);

        const defaults = {
            autoRotate: true,
            displacementScale: 0.45,
            cutOff: 0.15,
            shininess: 32,
        };
        const state = {...defaults};

        const textures = createTextures(redGPUContext);
        const geometry = new RedGPU.Primitive.Sphere(redGPUContext, 1.04, 28, 28);

        const features = [
            'color',
            'emissiveColor',
            'specularColor',
            'alpha',
            'ao',
            'diffuse',
            'displacement',
            'emissive',
            'normal',
            'specular',
        ];

        const spacingX = 3.55;
        const spacingY = 3.0;
        const count = features.length;

        const allMeshes = [];
        const allMaterials = [];
        const alphaMaterials = [];
        const displacementMaterials = [];

        // [KO] 호버 시 현재 구체 조합명을 표시하는 하단 미니멀 1줄 리드아웃
        // [EN] Minimal bottom single-line readout showing the hovered sphere combination
        const hoverReadout = new RedGPU.Display.TextField3D(redGPUContext);
        hoverReadout.text =
            `<div style="white-space:nowrap;text-align:center;padding:0 16px;font-size:22px;">` +
            `<span style="color:#9ca3af;font-weight:400;">hover any sphere to inspect combination (10x10)</span>` +
            `</div>`;
        hoverReadout.fontSize = 24;
        hoverReadout.worldSize = 0.95;
        hoverReadout.setPosition(0, -((count - 1) / 2) * spacingY - 2.35, 0.2);
        scene.addChild(hoverReadout);

        // [KO] 좌측 10개 행 라벨
        // [EN] Left 10 row labels
        const leftLabelX = -((count - 1) / 2) * spacingX - 4.1;
        const rowLabels = features.map((key, rowIdx) => {
            const y = ((count - 1) / 2 - rowIdx) * spacingY;
            const rowLabel = new RedGPU.Display.TextField3D(redGPUContext);
            rowLabel.text = key;
            rowLabel.color = BASE_COLORS[key] || '#cbd5e1';
            rowLabel.fontSize = 26;
            rowLabel.worldSize = 0.62;
            rowLabel.setPosition(leftLabelX, y, 0);
            rowLabel.material.useTint = true;
            rowLabel.material.tintBlendMode = RedGPU.Material.TINT_BLEND_MODE.SCREEN;
            rowLabel.material.tint.setColorByRGBA(255, 255, 255, 0);
            scene.addChild(rowLabel);
            return rowLabel;
        });

        // [KO] 상단 10개 열 헤더 및 10x10 = 100종 완전 대칭 매트릭스 생성
        // [EN] Top 10 column headers and full 10x10 = 100 symmetric matrix generation
        const headerY = ((count - 1) / 2) * spacingY + 2.3;
        const colLabels = [];
        let activeCol = -1;
        let activeRow = -1;

        const setFocus = (focusMesh, colIdx, rowIdx) => {
            if (activeCol >= 0) {
                colLabels[activeCol].setScale(1, 1, 1);
                colLabels[activeCol].material.tint.setColorByRGBA(255, 255, 255, 0);
            }
            if (activeRow >= 0) {
                rowLabels[activeRow].setScale(1, 1, 1);
                rowLabels[activeRow].material.tint.setColorByRGBA(255, 255, 255, 0);
            }
            activeCol = colIdx;
            activeRow = rowIdx;
            if (activeCol >= 0) {
                colLabels[activeCol].setScale(1.25, 1.25, 1);
                colLabels[activeCol].material.tint.setColorByRGBA(255, 255, 255, 0.75);
            }
            if (activeRow >= 0) {
                rowLabels[activeRow].setScale(1.25, 1.25, 1);
                rowLabels[activeRow].material.tint.setColorByRGBA(255, 255, 255, 0.75);
            }

            const hasFocus = Boolean(focusMesh);
            for (let i = 0; i < allMeshes.length; i++) {
                const isTarget = !hasFocus || allMeshes[i] === focusMesh;
                const mat = allMaterials[i];
                const nextOpacity = isTarget ? 1.0 : 0.15;
                mat.opacity = nextOpacity;
                if (mat.alphaTexture) {
                    mat.cutOff = state.cutOff * nextOpacity;
                }
            }
        };

        features.forEach((colKey, colIdx) => {
            const x = (colIdx - (count - 1) / 2) * spacingX;

            const colLabel = new RedGPU.Display.TextField3D(redGPUContext);
            colLabel.text = colKey;
            colLabel.color = BASE_COLORS[colKey] || '#e2e8f0';
            colLabel.fontSize = 26;
            colLabel.worldSize = 0.62;
            colLabel.setPosition(x, headerY, 0);
            colLabel.material.useTint = true;
            colLabel.material.tintBlendMode = RedGPU.Material.TINT_BLEND_MODE.SCREEN;
            colLabel.material.tint.setColorByRGBA(255, 255, 255, 0);
            scene.addChild(colLabel);
            colLabels.push(colLabel);

            features.forEach((rowKey, rowIdx) => {
                const material = createMaterialWithFeatures(redGPUContext, colKey, rowKey, textures, defaults);
                const y = ((count - 1) / 2 - rowIdx) * spacingY;
                const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
                mesh.setPosition(x, y, 0);

                if (colKey === 'alpha' || rowKey === 'alpha') {
                    mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
                    alphaMaterials.push(material);
                }
                if (colKey === 'displacement' || rowKey === 'displacement') {
                    displacementMaterials.push(material);
                }
                mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.OVER, () => {
                    hoverReadout.text = formatReadoutHTML(colKey, rowKey);
                    setFocus(mesh, colIdx, rowIdx);
                });
                mesh.addListener(RedGPU.Picking.PICKING_EVENT_TYPE.OUT, () => {
                    if (activeCol === colIdx && activeRow === rowIdx) {
                        setFocus(null, -1, -1);
                    }
                });

                scene.addChild(mesh);
                allMeshes.push(mesh);
                allMaterials.push(material);
            });
        });

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaSec = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            if (state.autoRotate && deltaSec > 0) {
                const rotStep = 18 * deltaSec;
                for (let i = 0; i < allMeshes.length; i++) {
                    allMeshes[i].rotationY += rotStep;
                }
            }
        });

        renderTestPane(redGPUContext, state, defaults, allMaterials, alphaMaterials, displacementMaterials);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, state, defaults, allMaterials, alphaMaterials, displacementMaterials) => {
    const syncDisplacement = () => {
        for (let i = 0; i < displacementMaterials.length; i++) {
            displacementMaterials[i].displacementScale = state.displacementScale;
        }
    };
    const syncCutOff = () => {
        for (let i = 0; i < alphaMaterials.length; i++) {
            alphaMaterials[i].cutOff = state.cutOff;
        }
    };
    const syncShininess = () => {
        for (let i = 0; i < allMaterials.length; i++) {
            allMaterials[i].shininess = state.shininess;
        }
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(state, 'autoRotate');
            pane.addBinding(state, 'displacementScale', {min: 0, max: 1.5, step: 0.01}).on('change', syncDisplacement);
            pane.addBinding(state, 'cutOff', {min: 0, max: 0.99, step: 0.01}).on('change', syncCutOff);
            pane.addBinding(state, 'shininess', {min: 4, max: 128, step: 1}).on('change', syncShininess);

            pane.addButton({title: 'Reset All'}).on('click', () => {
                Object.assign(state, defaults);
                syncDisplacement();
                syncCutOff();
                syncShininess();
                pane.refresh();
            });
        }
    });
};
