import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] InstancedMesh GPU LOD 예제
 * [EN] InstancedMesh GPU LOD example
 *
 * [KO] GPU 기반의 LOD(Level of Detail) 기능을 InstancingMesh에 적용하여 거리별 최적화 성능을 시연합니다.
 * [EN] Demonstrates GPU-based LOD (Level of Detail) on InstancingMesh for distance-based optimization performance.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.speedDistance = 10;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight());

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/the_sky_is_on_fire_1k.hdr'
        );
        view.ibl = ibl;
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.9;
        view.skybox = skybox;

        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = [0.82, 0.86, 0.92, 1.0];
        material.metallicFactor = 0.88;
        material.roughnessFactor = 0.2;

        const {
            instancingMesh,
            lodGeometries,
            initializeInstances
        } = createInstancedLODTest(redGPUContext, scene, material);
        const state = {animate: true};

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min(time - lastTime, 50) : 0;
            lastTime = time;
            if (state.animate) {
                instancingMesh.rotationY += deltaTime * 0.005;
            }
        });

        renderTestPane(redGPUContext, view, instancingMesh, lodGeometries, initializeInstances, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createInstancedLODTest = (redGPUContext, scene, material) => {
    const limitSize = RedGPU.Display.InstancingMesh.getLimitSize(redGPUContext);
    const maxInstanceCount = redGPUContext.detector.isMobile ? 100000 : Math.min(limitSize, 1000000);
    const instanceCount = redGPUContext.detector.isMobile ? 20000 : 200000;

    // [KO] 기본 메시(LOD 0) 생성 및 거리별 GPU LOD 단계(25, 50, 70) 등록
    // [EN] Create base mesh (LOD 0) and register distance-based GPU LOD levels (25, 50, 70)
    const lodGeometries = {
        lod25: new RedGPU.Primitive.Sphere(redGPUContext, 0.5, 8, 8, 8),
        lod50: new RedGPU.Primitive.Box(redGPUContext),
        lod70: new RedGPU.Primitive.Circle(redGPUContext, 0.5),
    };

    const instancingMesh = new RedGPU.Display.InstancingMesh(
        redGPUContext,
        maxInstanceCount,
        instanceCount,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.5, 32, 32, 32),
        material
    );
    instancingMesh.LODManager.addLOD(25, lodGeometries.lod25);
    instancingMesh.LODManager.addLOD(50, lodGeometries.lod50);
    instancingMesh.LODManager.addLOD(70, lodGeometries.lod70);
    scene.addChild(instancingMesh);

    let initializedCount = 0;
    const minSafeRadiusSq = 22 * 22;

    const initializeInstances = () => {
        const targetCount = instancingMesh.instanceCount;
        if (targetCount <= initializedCount) return;

        for (let i = initializedCount; i < targetCount; i++) {
            const child = instancingMesh.instanceChildren[i];
            let x = Math.random() * 500 - 250;
            let y = Math.random() * 500 - 250;
            let z = Math.random() * 500 - 250;
            if (x * x + y * y + z * z < minSafeRadiusSq) {
                x += x >= 0 ? 24 : -24;
            }
            child.setPosition(x, y, z);
            child.setScale(Math.random() * 2 + 1);
            child.setRotation(
                Math.random() * 360,
                Math.random() * 360,
                Math.random() * 360
            );
        }
        initializedCount = targetCount;
    };

    initializeInstances();
    return {instancingMesh, lodGeometries, initializeInstances};
};

const renderTestPane = (redGPUContext, view, instancingMesh, lodGeometries, initializeInstances, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const lodFolder = pane.addFolder({title: 'LODManager (Base: Sphere 32x32)', expanded: true});
            const lodState = {
                lod25_Sphere8x8: true,
                lod50_Box: true,
                lod70_Circle: true,
                get lodCount() {
                    return instancingMesh.LODManager.LODList.length;
                },
                get distances() {
                    return instancingMesh.LODManager.LODList.map((lod) => lod.distance).join(', ');
                }
            };

            const setupLODToggle = (key, distance, geometry) => {
                lodFolder.addBinding(lodState, key).on('change', (ev) => {
                    if (ev.value) {
                        instancingMesh.LODManager.addLOD(distance, geometry);
                    } else {
                        instancingMesh.LODManager.removeLOD(distance);
                    }
                    pane.refresh();
                });
            };

            setupLODToggle('lod25_Sphere8x8', 25, lodGeometries.lod25);
            setupLODToggle('lod50_Box', 50, lodGeometries.lod50);
            setupLODToggle('lod70_Circle', 70, lodGeometries.lod70);
            lodFolder.addBinding(lodState, 'lodCount', {readonly: true});
            lodFolder.addBinding(lodState, 'distances', {readonly: true});

            const instancingFolder = pane.addFolder({title: 'InstancingMesh', expanded: true});
            instancingFolder.addBinding(instancingMesh, 'instanceCount', {
                min: 100,
                max: instancingMesh.maxInstanceCount,
                step: 100
            }).on('change', initializeInstances);
            instancingFolder.addBinding(instancingMesh, 'maxInstanceCount', {
                readonly: true,
                format: (v) => `${Math.floor(v).toLocaleString()}`
            });
            instancingFolder.addBinding({getLimitSize: RedGPU.Display.InstancingMesh.getLimitSize(redGPUContext)}, 'getLimitSize', {
                readonly: true,
                format: (v) => `${Math.floor(v).toLocaleString()}`
            });
            instancingFolder.addBinding(state, 'animate');

            const statsFolder = pane.addFolder({title: 'Statistics', expanded: true});
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'numDrawCalls', {
                readonly: true,
                interval: 100
            });
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'numInstances', {
                readonly: true,
                interval: 100
            });
        }
    });
};
