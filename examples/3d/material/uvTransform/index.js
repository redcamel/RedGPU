import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] UV Transform 예제
 * [EN] UV Transform Example
 *
 * [KO] 12종 전체 프리미티브(Planar/Radial)에서 BitmapMaterial과 PhongMaterial의 textureOffset, textureScale 및 샘플러 addressMode에 따른 UV 스크롤링과 타일링 효과를 시연합니다.
 * [EN] Demonstrates texture UV scrolling and tiling across all 12 primitives (Planar/Radial) with switchable BitmapMaterial and PhongMaterial, controlling textureOffset, textureScale, and sampler addressMode.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 17.2;
        controller.tilt = -12;
        controller.pan = 0;
        controller.centerX = 0;
        controller.centerY = 0;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 24000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 3200);
        view.skybox.blur = 0.92;
        redGPUContext.addView(view);

        // [KO] PhongMaterial 전환 시 입체감과 스페큘러를 살리는 스튜디오 3점 조명
        // [EN] 3-point studio lighting for PhongMaterial mode
        const hemiLight = new RedGPU.Light.HemisphereLight('#dce8ff', '#3d2e28', 12000);
        scene.lightManager.hemisphereLight = hemiLight;

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.color.setColorByHEX('#fff6eb');
        directionalLight.lux = 52000;
        directionalLight.elevation = 50;
        directionalLight.azimuth = 38;
        scene.lightManager.addDirectionalLight(directionalLight);

        const rimLight = new RedGPU.Light.PointLight();
        rimLight.setPosition(-10, 5, -6);
        rimLight.color.setColorByHEX('#78b4ff');
        rimLight.radius = 36;
        rimLight.intensity = 35;
        scene.lightManager.addPointLight(rimLight);

        // [KO] 공유 UV 래핑 샘플러 및 BitmapMaterial / PhongMaterial 2세트 사전 생성
        // [EN] Create shared UV wrapping sampler and pre-allocated BitmapMaterial / PhongMaterial pairs
        const textureGrid = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/UV_Grid_Sm.jpg');
        const textureHTest = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/texture/h_test.jpg');

        const uvSampler = new RedGPU.Resource.Sampler(redGPUContext, {
            addressModeU: RedGPU.GPU_ADDRESS_MODE.REPEAT,
            addressModeV: RedGPU.GPU_ADDRESS_MODE.REPEAT,
        });

        const createBitmapMaterial = (texture) => {
            const mat = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);
            mat.diffuseTextureSampler = uvSampler;
            return mat;
        };

        const createPhongMaterial = (texture) => {
            const mat = new RedGPU.Material.PhongMaterial(redGPUContext);
            mat.diffuseTexture = texture;
            mat.diffuseTextureSampler = uvSampler;
            mat.shininess = 48;
            mat.specularStrength = 1.5;
            return mat;
        };

        const materialSets = {
            BitmapMaterial: {
                left: createBitmapMaterial(textureGrid),
                right: createBitmapMaterial(textureHTest),
            },
            PhongMaterial: {
                left: createPhongMaterial(textureGrid),
                right: createPhongMaterial(textureHTest),
            },
        };

        const allMaterials = [
            materialSets.BitmapMaterial.left,
            materialSets.BitmapMaterial.right,
            materialSets.PhongMaterial.left,
            materialSets.PhongMaterial.right,
        ];

        // [KO] 3x4 12종 전체 프리미티브 세트 + Radial UV 지원 3종
        // [EN] Full 3x4 12-primitive showcase with 3 Radial UV variants
        const radialGeos = {
            Cylinder: new RedGPU.Primitive.Cylinder(redGPUContext, 0.68, 0.68, 1.38, 32, 1, true, true, 0, Math.PI * 2, true, true),
            Circle: new RedGPU.Primitive.Circle(redGPUContext, 0.8, 48, 0, Math.PI * 2, true),
            Ring: new RedGPU.Primitive.Ring(redGPUContext, 0.4, 0.8, 48, 1, 0, Math.PI * 2, true),
        };

        const rows = [
            [
                {name: 'Box', geo: new RedGPU.Primitive.Box(redGPUContext, 1.28, 1.28, 1.28, 4, 4, 4), rotY: 22},
                {name: 'Capsule', geo: new RedGPU.Primitive.Capsule(redGPUContext, 0.48, 0.64, 24, 12)},
                {name: 'Sphere', geo: new RedGPU.Primitive.Sphere(redGPUContext, 0.8, 32, 32)},
                {
                    name: 'Cylinder',
                    geo: new RedGPU.Primitive.Cylinder(redGPUContext, 0.68, 0.68, 1.38, 32, 1, true, true, 0, Math.PI * 2, false, false),
                    rotX: 28,
                },
            ],
            [
                {name: 'Cone', geo: new RedGPU.Primitive.Cone(redGPUContext, 0.78, 1.38, 32, 1, true)},
                {name: 'Torus', geo: new RedGPU.Primitive.Torus(redGPUContext, 0.62, 0.23, 28, 44), rotX: 56},
                {name: 'TorusKnot', geo: new RedGPU.Primitive.TorusKnot(redGPUContext, 0.52, 0.16, 96, 24)},
                {name: 'Plane', geo: new RedGPU.Primitive.Plane(redGPUContext, 1.4, 1.4, 4, 4), doubleSided: true},
            ],
            [
                {
                    name: 'Ground',
                    geo: new RedGPU.Primitive.Ground(redGPUContext, 1.45, 1.45, 4, 4),
                    rotX: 52,
                    doubleSided: true
                },
                {
                    name: 'Circle',
                    geo: new RedGPU.Primitive.Circle(redGPUContext, 0.8, 48, 0, Math.PI * 2, false),
                    rotX: 52,
                    doubleSided: true,
                },
                {
                    name: 'Ring',
                    geo: new RedGPU.Primitive.Ring(redGPUContext, 0.4, 0.8, 48, 1, 0, Math.PI * 2, false),
                    rotX: 52,
                    doubleSided: true,
                },
                {
                    name: 'RoundedBox',
                    geo: new RedGPU.Primitive.RoundedBox(redGPUContext, 1.28, 1.28, 1.28, 0.2, 6),
                    rotY: 22
                },
            ],
        ];

        const pairGapX = 2.15;
        const itemGapX = 5.5;
        const rowGapY = 3.6;

        const leftMeshes = [];
        const rightMeshes = [];

        const createMesh = (geo, material, posX, posY, item) => {
            const mesh = new RedGPU.Display.Mesh(redGPUContext, geo, material);
            mesh.setPosition(posX, posY, 0);
            if (item.rotX) mesh.rotationX = item.rotX;
            if (item.rotY) mesh.rotationY = item.rotY;
            if (item.doubleSided) mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
            scene.addChild(mesh);
            return mesh;
        };

        rows.forEach((primitives, rowIndex) => {
            const y = (1 - rowIndex) * rowGapY;
            const startX = -((primitives.length - 1) * itemGapX) / 2;

            primitives.forEach((item, colIndex) => {
                const x = startX + colIndex * itemGapX;
                const radialGeo = radialGeos[item.name];

                const nameLabel = new RedGPU.Display.TextField3D(redGPUContext);
                nameLabel.text = item.name;
                nameLabel.worldSize = 0.54;
                nameLabel.color = '#f1f5f9';
                nameLabel.setPosition(x, y + 1.24, 0);
                scene.addChild(nameLabel);

                leftMeshes.push(createMesh(item.geo, materialSets.BitmapMaterial.left, x - pairGapX / 2, y, item));
                rightMeshes.push(createMesh(radialGeo || item.geo, materialSets.BitmapMaterial.right, x + pairGapX / 2, y, item));

                if (radialGeo) {
                    const planarLabel = new RedGPU.Display.TextField3D(redGPUContext);
                    planarLabel.text = 'Planar';
                    planarLabel.worldSize = 0.4;
                    planarLabel.color = '#cbd5e1';
                    planarLabel.setPosition(x - pairGapX / 2, y - 1.18, 0);
                    scene.addChild(planarLabel);

                    const radialLabel = new RedGPU.Display.TextField3D(redGPUContext);
                    radialLabel.text = 'Radial';
                    radialLabel.worldSize = 0.4;
                    radialLabel.color = '#cbd5e1';
                    radialLabel.setPosition(x + pairGapX / 2, y - 1.18, 0);
                    scene.addChild(radialLabel);
                }
            });
        });

        const defaultState = {
            materialType: 'BitmapMaterial',
            autoScroll: true,
            speedU: 0.22,
            speedV: 0.14,
            offsetU: 0,
            offsetV: 0,
            scaleU: 2,
            scaleV: 2,
            addressModeU: RedGPU.GPU_ADDRESS_MODE.REPEAT,
            addressModeV: RedGPU.GPU_ADDRESS_MODE.REPEAT,
        };

        const uvState = {...defaultState};
        const offsetBuffer = [uvState.offsetU, uvState.offsetV];
        const scaleBuffer = [uvState.scaleU, uvState.scaleV];

        const applyMaterialType = () => {
            const pair = materialSets[uvState.materialType];
            for (let i = 0; i < leftMeshes.length; i++) {
                leftMeshes[i].material = pair.left;
                rightMeshes[i].material = pair.right;
            }
        };

        const applyOffset = () => {
            offsetBuffer[0] = uvState.offsetU;
            offsetBuffer[1] = uvState.offsetV;
            for (let i = 0; i < allMaterials.length; i++) {
                allMaterials[i].textureOffset = offsetBuffer;
            }
        };

        const applyScale = () => {
            scaleBuffer[0] = uvState.scaleU;
            scaleBuffer[1] = uvState.scaleV;
            for (let i = 0; i < allMaterials.length; i++) {
                allMaterials[i].textureScale = scaleBuffer;
            }
        };

        applyOffset();
        applyScale();

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaSec = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;

            if (uvState.autoScroll && deltaSec > 0) {
                uvState.offsetU += uvState.speedU * deltaSec;
                uvState.offsetV += uvState.speedV * deltaSec;

                if (uvState.offsetU > 2) uvState.offsetU -= 4;
                if (uvState.offsetV > 2) uvState.offsetV -= 4;
                if (uvState.offsetU < -2) uvState.offsetU += 4;
                if (uvState.offsetV < -2) uvState.offsetV += 4;

                applyOffset();
            }
        });

        renderTestPane(redGPUContext, uvSampler, uvState, defaultState, applyMaterialType, applyOffset, applyScale);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, uvSampler, uvState, defaultState, applyMaterialType, applyOffset, applyScale) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folderMaterial = pane.addFolder({title: 'Material', expanded: true});
            folderMaterial.addBinding(uvState, 'materialType', {
                options: {
                    BitmapMaterial: 'BitmapMaterial',
                    PhongMaterial: 'PhongMaterial',
                },
            }).on('change', applyMaterialType);

            const folderTransform = pane.addFolder({title: 'UV Transform', expanded: true});
            const offsetUBinding = folderTransform.addBinding(uvState, 'offsetU', {
                min: -2,
                max: 2,
                step: 0.01
            }).on('change', () => {
                if (!uvState.autoScroll) applyOffset();
            });
            const offsetVBinding = folderTransform.addBinding(uvState, 'offsetV', {
                min: -2,
                max: 2,
                step: 0.01
            }).on('change', () => {
                if (!uvState.autoScroll) applyOffset();
            });
            folderTransform.addBinding(uvState, 'scaleU', {min: 0.25, max: 6, step: 0.05}).on('change', applyScale);
            folderTransform.addBinding(uvState, 'scaleV', {min: 0.25, max: 6, step: 0.05}).on('change', applyScale);

            const folderScroll = pane.addFolder({title: 'Auto Scroll', expanded: true});
            const autoScrollBinding = folderScroll.addBinding(uvState, 'autoScroll');
            folderScroll.addBinding(uvState, 'speedU', {min: -1, max: 1, step: 0.01});
            folderScroll.addBinding(uvState, 'speedV', {min: -1, max: 1, step: 0.01});

            const addressOptions = {
                Repeat: RedGPU.GPU_ADDRESS_MODE.REPEAT,
                'Mirror Repeat': RedGPU.GPU_ADDRESS_MODE.MIRRORED_REPEAT,
                'Clamp to Edge': RedGPU.GPU_ADDRESS_MODE.CLAMP_TO_EDGE,
            };

            const folderSampler = pane.addFolder({title: 'Sampler Address Mode', expanded: true});
            folderSampler.addBinding(uvState, 'addressModeU', {options: addressOptions}).on('change', (ev) => {
                uvSampler.addressModeU = ev.value;
            });
            folderSampler.addBinding(uvState, 'addressModeV', {options: addressOptions}).on('change', (ev) => {
                uvSampler.addressModeV = ev.value;
            });

            const syncOffsetDisabled = () => {
                offsetUBinding.disabled = uvState.autoScroll;
                offsetVBinding.disabled = uvState.autoScroll;
            };
            autoScrollBinding.on('change', syncOffsetDisabled);
            syncOffsetDisabled();

            pane.addButton({title: 'Reset All'}).on('click', () => {
                Object.assign(uvState, defaultState);
                uvSampler.addressModeU = defaultState.addressModeU;
                uvSampler.addressModeV = defaultState.addressModeV;
                applyMaterialType();
                applyOffset();
                applyScale();
                syncOffsetDisabled();
                pane.refresh();
            });

            const timerId = setInterval(() => {
                if (redGPUContext.destroyed) {
                    clearInterval(timerId);
                    return;
                }
                if (uvState.autoScroll) {
                    offsetUBinding.refresh();
                    offsetVBinding.refresh();
                }
            }, 120);
        }
    });
};
