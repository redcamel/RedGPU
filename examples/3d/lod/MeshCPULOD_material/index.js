import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Mesh Multi-Material CPU LOD 예제
 * [EN] Mesh Multi-Material CPU LOD example
 *
 * [KO] 다수의 개별 Mesh 객체에 대해 거리별로 지오메트리와 머티리얼을 동시에 변경하는 CPU 기반 LOD 기능을 시연합니다.
 * [EN] Demonstrates CPU-based LOD functionality that simultaneously changes geometry and materials by distance for multiple individual Mesh objects.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.speedDistance = 3;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.intensity = 1.8;
        scene.lightManager.addDirectionalLight(directionalLight);

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/cowboy_town_saloon_1k.hdr'
        );
        view.ibl = ibl;
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.88;
        view.skybox = skybox;

        const group = new RedGPU.Display.Group3D();
        scene.addChild(group);
        const state = {animate: true};

        createMeshCPUMaterialLODTest(redGPUContext, view, group, state);

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min(time - lastTime, 50) : 0;
            lastTime = time;
            if (state.animate) {
                group.rotationY += deltaTime * 0.008;
            }
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createMeshCPUMaterialLODTest = (redGPUContext, view, group, state) => {
    const url = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Suzanne/glTF/Suzanne.gltf';

    new RedGPU.GLTFLoader(redGPUContext, url, (result) => {
        const baseMeshNode = result.resultMesh.children[0];
        const maxNum = redGPUContext.detector.isMobile ? 800 : 3000;

        const lod25Geometry = baseMeshNode.geometry;
        const lod50Geometry = new RedGPU.Primitive.Sphere(redGPUContext);
        const lod70Geometry = new RedGPU.Primitive.Box(redGPUContext);

        // [KO] 거리별 서로 다른 재질 클래스 혼합 (Base: PBRMaterial ➔ 25/50: PhongMaterial ➔ 70: ColorMaterial)
        // [EN] Mix distinct material classes by distance (Base: PBRMaterial ➔ 25/50: PhongMaterial ➔ 70: ColorMaterial)
        const materialLOD0 = new RedGPU.Material.PhongMaterial(redGPUContext, '#e0b060');
        const materialLOD1 = new RedGPU.Material.PhongMaterial(redGPUContext, '#4eb8d8');
        const materialLOD2 = new RedGPU.Material.ColorMaterial(redGPUContext, '#5b78c7');

        const minSafeRadiusSq = 18 * 18;

        // [KO] 다수의 개별 Mesh 생성 및 거리별 지오메트리·머티리얼 CPU LOD(25, 50, 70) 등록
        // [EN] Create multiple individual Meshes and register distance-based geometry and material CPU LOD levels (25, 50, 70)
        for (let i = 0; i < maxNum; i++) {
            const mesh = new RedGPU.Display.Mesh(redGPUContext, baseMeshNode.geometry, baseMeshNode.material);
            let x = Math.random() * 140 - 70;
            let y = Math.random() * 140 - 70;
            let z = Math.random() * 140 - 70;
            if (x * x + y * y + z * z < minSafeRadiusSq) {
                x += x >= 0 ? 20 : -20;
            }
            mesh.setPosition(x, y, z);
            mesh.setRotation(0, Math.random() * 360, 0);

            mesh.LODManager.addLOD(25, lod25Geometry, materialLOD0);
            mesh.LODManager.addLOD(50, lod50Geometry, materialLOD1);
            mesh.LODManager.addLOD(70, lod70Geometry, materialLOD2);
            group.addChild(mesh);
        }

        renderTestPane(redGPUContext, view, group, {
            lod25Geometry,
            lod50Geometry,
            lod70Geometry,
            materialLOD0,
            materialLOD1,
            materialLOD2,
            state
        });
    });
};

const renderTestPane = (redGPUContext, view, group, config) => {
    const {lod25Geometry, lod50Geometry, lod70Geometry, materialLOD0, materialLOD1, materialLOD2, state} = config;

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const lodFolder = pane.addFolder({title: 'LODManager (Base: PBR Suzanne)', expanded: true});
            const lodState = {
                lod25_PhongSuzanne: true,
                lod50_PhongSphere: true,
                lod70_ColorBox: true,
                get lodCount() {
                    return group.children[0]?.LODManager.LODList.length || 0;
                },
                get distances() {
                    return (group.children[0]?.LODManager.LODList || []).map((lod) => lod.distance).join(', ');
                }
            };

            const updateAllLODs = (distance, enabled, geometry, material) => {
                group.children.forEach((mesh) => {
                    if (mesh instanceof RedGPU.Display.Mesh) {
                        if (enabled) {
                            const exists = mesh.LODManager.LODList.some((lod) => lod.distance === distance);
                            if (!exists) mesh.LODManager.addLOD(distance, geometry, material);
                        } else {
                            mesh.LODManager.removeLOD(distance);
                        }
                    }
                });
            };

            const setupLODToggle = (key, distance, geometry, material) => {
                lodFolder.addBinding(lodState, key).on('change', (ev) => {
                    updateAllLODs(distance, ev.value, geometry, material);
                    pane.refresh();
                });
            };

            setupLODToggle('lod25_PhongSuzanne', 25, lod25Geometry, materialLOD0);
            setupLODToggle('lod50_PhongSphere', 50, lod50Geometry, materialLOD1);
            setupLODToggle('lod70_ColorBox', 70, lod70Geometry, materialLOD2);
            lodFolder.addBinding(lodState, 'lodCount', {readonly: true});
            lodFolder.addBinding(lodState, 'distances', {readonly: true});
            lodFolder.addBinding(state, 'animate');

            const statsFolder = pane.addFolder({title: 'Statistics', expanded: true});
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'numDrawCalls', {
                readonly: true,
                interval: 100
            });
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'num3DObjects', {
                readonly: true,
                interval: 100
            });
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'numTriangles', {
                readonly: true,
                interval: 100
            });
        }
    });
};
