import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Tint Basic 예제
 * [EN] Tint Basic example
 *
 * [KO] 각 그룹 좌측의 NO TINT 기준 열과 전체 23종 TINT_BLEND_MODE를 상·하 2개 그룹으로 나누어 4종 머티리얼(Color, Bitmap, Phong, PBR)의 틴트 블렌드 차이를 한 화면에서 비교합니다.
 * [EN] Splits a NO TINT baseline column and all 23 TINT_BLEND_MODE options into two stacked groups across 4 material types (Color, Bitmap, Phong, PBR) for full single-screen comparison.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const modeEntries = Object.entries(RedGPU.Material.TINT_BLEND_MODE);
        const halfCount = Math.ceil(modeEntries.length / 2); // 12 + 11
        const groups = [modeEntries.slice(0, halfCount), modeEntries.slice(halfCount)];

        const maxCols = halfCount + 1; // NO TINT + 12 modes
        const colSpacing = 2.85;
        const rowSpacing = 2.2;
        const startX = -((maxCols - 1) * colSpacing) / 2;
        const labelX = startX - 3.9;
        const groupTopY = [9.8, -2.4];

        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerX = -1.9;
        controller.centerY = 1.3;
        controller.distance = 31;
        controller.tilt = 0;
        controller.pan = 0;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 25000);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 1.0;
        redGPUContext.addView(view);

        const geometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.78, 24, 24);
        const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/texture/tint_calibration.webp');
        const materialLabels = ['ColorMaterial', 'BitmapMaterial', 'PhongMaterial', 'PBRMaterial'];

        const createMaterialByRow = (rowIndex) => {
            if (rowIndex === 0) {
                return new RedGPU.Material.ColorMaterial(redGPUContext, '#7a9bc2');
            }
            if (rowIndex === 1) {
                return new RedGPU.Material.BitmapMaterial(redGPUContext, texture);
            }
            if (rowIndex === 2) {
                const mat = new RedGPU.Material.PhongMaterial(redGPUContext, '#ffffff');
                mat.diffuseTexture = texture;
                return mat;
            }
            const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
            mat.baseColorTexture = texture;
            mat.metallicFactor = 0.35;
            mat.roughnessFactor = 0.32;
            return mat;
        };

        const meshes = [];
        const tintMaterials = [];

        groups.forEach((groupModes, groupIndex) => {
            const topY = groupTopY[groupIndex];

            // [KO] 각 그룹 좌측에 4종 재질 행 헤더 배치
            // [EN] Place 4 material row headers on the left side of each group
            materialLabels.forEach((title, rowIndex) => {
                const rowHeader = new RedGPU.Display.TextField3D(redGPUContext, title);
                rowHeader.setPosition(labelX, topY - rowIndex * rowSpacing, 0);
                rowHeader.fontSize = 20;
                rowHeader.worldSize = 0.72;
                rowHeader.color = '#f8fafc';
                rowHeader.background = 'rgba(15, 18, 28, 0.84)';
                rowHeader.padding = '6px 14px';
                rowHeader.borderRadius = '8px';
                scene.addChild(rowHeader);
            });

            // [KO] 첫 번째 열: 원본 비교용 NO TINT 기준 라인 (글로벌 틴트 제어 제외)
            // [EN] First column: NO TINT baseline column (excluded from global tint controls)
            const noTintHeader = new RedGPU.Display.TextField3D(redGPUContext, 'NO TINT');
            noTintHeader.setPosition(startX, topY + 1.85, 0);
            noTintHeader.fontSize = 18;
            noTintHeader.worldSize = 0.64;
            noTintHeader.color = '#f8fafc';
            noTintHeader.background = 'rgba(15, 118, 110, 0.9)';
            noTintHeader.padding = '5px 10px';
            noTintHeader.borderRadius = '8px';
            scene.addChild(noTintHeader);

            for (let rowIndex = 0; rowIndex < 4; rowIndex++) {
                const baseMaterial = createMaterialByRow(rowIndex);
                baseMaterial.useTint = false;
                const baseMesh = new RedGPU.Display.Mesh(redGPUContext, geometry, baseMaterial);
                baseMesh.setPosition(startX, topY - rowIndex * rowSpacing, 0);
                scene.addChild(baseMesh);
                meshes.push(baseMesh);
            }

            // [KO] 나머지 열: 가로 TINT_BLEND_MODE(열) × 세로 4종 재질(행) 배치
            // [EN] Remaining columns: horizontal TINT_BLEND_MODE (columns) × vertical 4 material types (rows)
            groupModes.forEach(([modeName, modeValue], colIndex) => {
                const x = startX + (colIndex + 1) * colSpacing;

                const colHeader = new RedGPU.Display.TextField3D(redGPUContext, modeName);
                colHeader.setPosition(x, topY + 1.85, 0);
                colHeader.fontSize = 18;
                colHeader.worldSize = 0.64;
                colHeader.color = '#e2e8f0';
                colHeader.background = 'rgba(15, 18, 28, 0.78)';
                colHeader.padding = '5px 10px';
                colHeader.borderRadius = '8px';
                scene.addChild(colHeader);

                for (let rowIndex = 0; rowIndex < 4; rowIndex++) {
                    const material = createMaterialByRow(rowIndex);
                    material.useTint = true;
                    material.tintBlendMode = modeValue;
                    material.tint.setColorByRGBA(255, 128, 0, 0.85);

                    const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
                    mesh.setPosition(x, topY - rowIndex * rowSpacing, 0);
                    scene.addChild(mesh);

                    meshes.push(mesh);
                    tintMaterials.push(material);
                }
            });
        });

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
            for (let i = 0, len = meshes.length; i < len; i++) {
                meshes[i].rotationX += 0.4;
                meshes[i].rotationY += 0.5;
            }
        });

        renderTestPane(redGPUContext, tintMaterials);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, materials) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Global Tint Control', expanded: true});
            const firstMat = materials[0];

            const tintConfig = {
                tint: {
                    r: firstMat.tint.r,
                    g: firstMat.tint.g,
                    b: firstMat.tint.b,
                    a: firstMat.tint.a
                },
                useTint: firstMat.useTint
            };

            folder.addBinding(tintConfig, 'useTint').on('change', (ev) => {
                for (let i = 0, len = materials.length; i < len; i++) {
                    materials[i].useTint = ev.value;
                }
            });

            folder.addBlade({view: 'separator'});

            folder.addBinding(tintConfig, 'tint', {
                picker: 'inline',
                view: 'color',
                expanded: true
            }).on('change', (ev) => {
                const {r, g, b, a} = ev.value;
                const ir = Math.floor(r);
                const ig = Math.floor(g);
                const ib = Math.floor(b);
                for (let i = 0, len = materials.length; i < len; i++) {
                    materials[i].tint.setColorByRGBA(ir, ig, ib, a);
                }
            });
        }
    });
};
