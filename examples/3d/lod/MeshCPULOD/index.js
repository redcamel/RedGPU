import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Mesh CPU LOD 예제
 * [EN] Mesh CPU LOD example
 *
 * [KO] CPU 기반의 LOD(Level of Detail) 기능을 개별 Mesh 객체들에 적용하여 거리별 최적화 성능을 시연합니다.
 * [EN] Demonstrates CPU-based LOD (Level of Detail) on individual Mesh objects for distance-based optimization performance.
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
            '../../../assets/hdr/Cannon_Exterior.hdr'
        );
        view.ibl = ibl;
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.9;
        view.skybox = skybox;

        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = [0.86, 0.93, 1.0, 1.0];
        material.metallicFactor = 0.9;
        material.roughnessFactor = 0.16;

        const {group, lodGeometries} = createMeshCPULODTest(redGPUContext, scene, material);
        const state = {animate: true};

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min(time - lastTime, 50) : 0;
            lastTime = time;
            if (state.animate) {
                group.rotationY += deltaTime * 0.008;
            }
        });

        renderTestPane(redGPUContext, view, group, lodGeometries, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createMeshCPULODTest = (redGPUContext, scene, material) => {
    const maxNum = redGPUContext.detector.isMobile ? 1000 : 5000;
    const baseGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 1, 32, 32, 32);
    const lod25Geometry = new RedGPU.Primitive.Sphere(redGPUContext, 1, 5, 5, 5);
    const lod50Geometry = new RedGPU.Primitive.Box(redGPUContext, 2, 2, 2);
    const lod70Geometry = new RedGPU.Primitive.Circle(redGPUContext, 1);

    const group = new RedGPU.Display.Group3D();
    scene.addChild(group);

    const minSafeRadiusSq = 18 * 18;

    // [KO] 다수의 개별 Mesh 생성 및 거리별 CPU LOD 단계(25, 50, 70) 등록
    // [EN] Create multiple individual Meshes and register distance-based CPU LOD levels (25, 50, 70)
    for (let i = 0; i < maxNum; i++) {
        const mesh = new RedGPU.Display.Mesh(redGPUContext, baseGeometry, material);
        let x = Math.random() * 140 - 70;
        let y = Math.random() * 140 - 70;
        let z = Math.random() * 140 - 70;
        if (x * x + y * y + z * z < minSafeRadiusSq) {
            x += x >= 0 ? 20 : -20;
        }
        mesh.setPosition(x, y, z);
        mesh.setRotation(
            Math.random() * 360,
            Math.random() * 360,
            Math.random() * 360
        );

        mesh.LODManager.addLOD(25, lod25Geometry);
        mesh.LODManager.addLOD(50, lod50Geometry);
        mesh.LODManager.addLOD(70, lod70Geometry);
        group.addChild(mesh);
    }

    return {group, lodGeometries: {lod25Geometry, lod50Geometry, lod70Geometry}};
};

const renderTestPane = (redGPUContext, view, group, lodGeometries, state) => {
    const {lod25Geometry, lod50Geometry, lod70Geometry} = lodGeometries;

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const lodFolder = pane.addFolder({title: 'LODManager (Base: Sphere 32x32)', expanded: true});
            const lodState = {
                lod25_Sphere5x5: true,
                lod50_Box: true,
                lod70_Circle: true,
                get lodCount() {
                    return group.children[0]?.LODManager.LODList.length || 0;
                },
                get distances() {
                    return (group.children[0]?.LODManager.LODList || []).map((lod) => lod.distance).join(', ');
                }
            };

            const updateAllLODs = (distance, enabled, geometry) => {
                group.children.forEach((mesh) => {
                    if (mesh instanceof RedGPU.Display.Mesh) {
                        if (enabled) {
                            const exists = mesh.LODManager.LODList.some((lod) => lod.distance === distance);
                            if (!exists) mesh.LODManager.addLOD(distance, geometry);
                        } else {
                            mesh.LODManager.removeLOD(distance);
                        }
                    }
                });
            };

            const setupLODToggle = (key, distance, geometry) => {
                lodFolder.addBinding(lodState, key).on('change', (ev) => {
                    updateAllLODs(distance, ev.value, geometry);
                    pane.refresh();
                });
            };

            setupLODToggle('lod25_Sphere5x5', 25, lod25Geometry);
            setupLODToggle('lod50_Box', 50, lod50Geometry);
            setupLODToggle('lod70_Circle', 70, lod70Geometry);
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
