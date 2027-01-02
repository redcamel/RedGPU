import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] InstancedMesh Multi-Material GPU LOD 예제
 * [EN] InstancedMesh Multi-Material GPU LOD example
 *
 * [KO] 인스턴싱 메시에서 거리별로 지오메트리와 머티리얼을 동시에 변경하는 GPU 기반 LOD 기능을 시연합니다.
 * [EN] Demonstrates GPU-based LOD functionality that simultaneously changes geometry and materials by distance in instanced meshes.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.speedDistance = 10;
        controller.maxTilt = 0;
        controller.distance = 300;
        controller.tilt = -32;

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

        const state = {animate: true};
        let activeInstancingMesh = null;
        const lodLabels = createLODLabels(redGPUContext, scene);

        createInstancedMaterialLODTest(redGPUContext, view, scene, state, lodLabels, (mesh) => {
            activeInstancingMesh = mesh;
        });

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min(time - lastTime, 50) : 0;
            lastTime = time;
            if (state.animate && activeInstancingMesh) {
                activeInstancingMesh.rotationY += deltaTime * 0.004;
            }
            updateLODLabelPositions(view.camera, lodLabels);
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createLODLabels = (redGPUContext, scene) => {
    const specs = [
        {
            key: 'base',
            text: 'Base · PBRMaterial',
            targetDist: 330,
            labelY: 16,
            border: '1px solid rgba(226, 232, 240, 0.45)'
        },
        {
            key: 'lod500',
            text: 'LOD 500 · PhongMaterial',
            targetDist: 625,
            labelY: 14,
            border: '1px solid rgba(224, 176, 96, 0.78)'
        },
        {
            key: 'lod750',
            text: 'LOD 750 · PhongMaterial',
            targetDist: 875,
            labelY: 18,
            border: '1px solid rgba(78, 184, 216, 0.78)'
        },
        {
            key: 'lod1000',
            text: 'LOD 1000 · ColorMaterial',
            targetDist: 1140,
            labelY: 28,
            border: '1px solid rgba(91, 120, 199, 0.78)'
        },
    ];

    return specs.map((spec) => {
        const label = new RedGPU.Display.TextField3D(redGPUContext, spec.text);
        label.useBillboard = true;
        label.usePixelSize = true;
        label.fontSize = 12;
        label.fontWeight = '600';
        label.color = '#f1f5f9';
        label.background = 'rgba(15, 23, 42, 0.68)';
        label.padding = '4px 10px';
        label.borderRadius = '6px';
        label.border = spec.border;
        scene.addChild(label);
        return {key: spec.key, label, targetDist: spec.targetDist, labelY: spec.labelY, enabled: true};
    });
};

const updateLODLabelPositions = (camera, lodLabels) => {
    const cx = camera.x;
    const cy = camera.y;
    const cz = camera.z;
    const horizLen = Math.hypot(cx, cz);
    const dirX = horizLen > 0.001 ? -cx / horizLen : 0;
    const dirZ = horizLen > 0.001 ? -cz / horizLen : -1;

    for (let i = 0, len = lodLabels.length; i < len; i++) {
        const item = lodLabels[i];
        if (!item.enabled) {
            item.label.visible = false;
            continue;
        }
        const dy = cy - item.labelY;
        const distSq = item.targetDist * item.targetDist - dy * dy;
        const horizDist = distSq > 0 ? Math.sqrt(distSq) : 0;
        const x = cx + dirX * horizDist;
        const z = cz + dirZ * horizDist;
        const fromOrigin = Math.hypot(x, z);
        if (fromOrigin <= 980) {
            item.label.visible = true;
            item.label.setPosition(x, item.labelY, z);
        } else {
            item.label.visible = false;
        }
    }
};

const createInstancedMaterialLODTest = (redGPUContext, view, scene, state, lodLabels, onReady) => {
    const maxInstanceCount = 20000;
    const instanceCount = redGPUContext.detector.isMobile ? 2500 : 5000;
    const url = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Suzanne/glTF/Suzanne.gltf';

    new RedGPU.GLTFLoader(redGPUContext, url, (result) => {
        const baseMesh = result.resultMesh.children[0];

        // [KO] 거리별 서로 다른 재질 클래스 혼합 (Base: PBRMaterial ➔ 500/750: PhongMaterial ➔ 1000: ColorMaterial)
        // [EN] Mix distinct material classes by distance (Base: PBRMaterial ➔ 500/750: PhongMaterial ➔ 1000: ColorMaterial)
        const materialLOD0 = new RedGPU.Material.PhongMaterial(redGPUContext, '#e0b060');
        const materialLOD1 = new RedGPU.Material.PhongMaterial(redGPUContext, '#4eb8d8');
        const materialLOD2 = new RedGPU.Material.ColorMaterial(redGPUContext, '#5b78c7');

        const lodGeometries = {
            lod500: baseMesh.geometry,
            lod750: new RedGPU.Primitive.Box(redGPUContext),
            lod1000: new RedGPU.Primitive.Ground(redGPUContext),
        };

        // [KO] GLTF 지오메트리 기반 InstancingMesh 생성 및 거리별 지오메트리·머티리얼 LOD(500, 750, 1000) 등록
        // [EN] Create GLTF-based InstancingMesh and register distance-based geometry and material LOD levels (500, 750, 1000)
        const instancingMesh = new RedGPU.Display.InstancingMesh(
            redGPUContext,
            maxInstanceCount,
            instanceCount,
            baseMesh.geometry,
            baseMesh.material
        );
        instancingMesh.LODManager.addLOD(500, lodGeometries.lod500, materialLOD0);
        instancingMesh.LODManager.addLOD(750, lodGeometries.lod750, materialLOD1);
        instancingMesh.LODManager.addLOD(1000, lodGeometries.lod1000, materialLOD2);
        scene.addChild(instancingMesh);
        onReady(instancingMesh);

        let initializedCount = 0;
        const ringSpacing = 32;
        const twoPi = Math.PI * 2;
        let ringIndex = 1;
        let slotIndex = 0;
        let ringSlotCount = Math.max(6, Math.round((twoPi * ringSpacing) / ringSpacing));
        let coordX = 0;
        let coordZ = 0;

        const advanceRingCoord = () => {
            const r = ringIndex * ringSpacing;
            const angle = (slotIndex / ringSlotCount) * twoPi;
            coordX = Math.cos(angle) * r;
            coordZ = Math.sin(angle) * r;
            slotIndex++;
            if (slotIndex >= ringSlotCount) {
                ringIndex++;
                slotIndex = 0;
                ringSlotCount = Math.max(6, Math.round((twoPi * ringIndex * ringSpacing) / ringSpacing));
            }
        };

        const initializeInstances = () => {
            const targetCount = instancingMesh.instanceCount;
            if (targetCount <= initializedCount) return;

            for (let i = initializedCount; i < targetCount; i++) {
                const child = instancingMesh.instanceChildren[i];
                advanceRingCoord();
                child.setPosition(coordX, 0, coordZ);
                child.setRotation(0, Math.random() * 360, 0);
                child.setScale(5.5 + Math.random() * 4.5);
            }
            initializedCount = targetCount;
        };

        initializeInstances();

        renderTestPane(redGPUContext, view, instancingMesh, {
            lodGeometries,
            materialLOD0,
            materialLOD1,
            materialLOD2,
            initializeInstances,
            state,
            lodLabels
        });
    });
};

const renderTestPane = (redGPUContext, view, instancingMesh, config) => {
    const {lodGeometries, materialLOD0, materialLOD1, materialLOD2, initializeInstances, state, lodLabels} = config;

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const lodFolder = pane.addFolder({title: 'LODManager (Base: PBR Suzanne)', expanded: true});
            const lodState = {
                lod500_PhongSuzanne: true,
                lod750_PhongBox: true,
                lod1000_ColorGround: true,
                get lodCount() {
                    return instancingMesh.LODManager.LODList.length;
                },
                get distances() {
                    return instancingMesh.LODManager.LODList.map((lod) => lod.distance).join(', ');
                }
            };

            const setupLODToggle = (key, distance, geometry, material, labelKey) => {
                const labelEntry = lodLabels.find((item) => item.key === labelKey);
                lodFolder.addBinding(lodState, key).on('change', (ev) => {
                    if (ev.value) {
                        instancingMesh.LODManager.addLOD(distance, geometry, material);
                    } else {
                        instancingMesh.LODManager.removeLOD(distance);
                    }
                    if (labelEntry) labelEntry.enabled = ev.value;
                    pane.refresh();
                });
            };

            setupLODToggle('lod500_PhongSuzanne', 500, lodGeometries.lod500, materialLOD0, 'lod500');
            setupLODToggle('lod750_PhongBox', 750, lodGeometries.lod750, materialLOD1, 'lod750');
            setupLODToggle('lod1000_ColorGround', 1000, lodGeometries.lod1000, materialLOD2, 'lod1000');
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
