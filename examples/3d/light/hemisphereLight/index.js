import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] HemisphereLight (2색 반구 환경광) 예제
 * [EN] HemisphereLight (Two-Tone Sky/Ground Ambient Light) Example
 *
 * [KO] IBL 없이도 하늘(skyColor)과 지면 반사(groundColor) 두 색상으로 자연스러운 상·하 입체감을 부여하는 HemisphereLight를 시연합니다.
 * [EN] Demonstrates HemisphereLight blending sky and ground bounce colors by surface normal for natural outdoor depth without IBL.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 11.5;
        controller.tilt = -12;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const hemisphereLight = new RedGPU.Light.HemisphereLight('#b9d9f5', '#7c634a', 20000);
        scene.lightManager.hemisphereLight = hemisphereLight;

        const ambientLight = new RedGPU.Light.AmbientLight('#b9d9f5', 20000);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.6, -0.9], '#fff6e5', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);

        createShowcaseScene(redGPUContext, scene);
        loadSuzanne(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, scene, hemisphereLight, ambientLight, directionalLight);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createShowcaseScene = (redGPUContext, scene) => {
    const groundMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    groundMat.baseColorFactor = [0.56, 0.49, 0.40, 1.0];
    groundMat.roughnessFactor = 0.92;
    const ground = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Plane(redGPUContext, 60, 60),
        groundMat
    );
    ground.rotationX = -90;
    ground.y = -0.02;
    ground.receiveShadow = true;
    scene.addChild(ground);

    const phongMat = new RedGPU.Material.PhongMaterial(redGPUContext, '#ebebef');
    phongMat.shininess = 32;

    const pbrMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    pbrMat.baseColorFactor = [0.92, 0.92, 0.94, 1.0];
    pbrMat.roughnessFactor = Math.sqrt(2 / (phongMat.shininess + 2));
    pbrMat.metallicFactor = 0.0;

    const sphereGeo = new RedGPU.Primitive.Sphere(redGPUContext, 1.3, 32, 32);

    const leftPhongSphere = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, phongMat);
    leftPhongSphere.setPosition(-3.8, 1.5, 0);
    leftPhongSphere.castShadow = true;
    leftPhongSphere.receiveShadow = true;
    scene.addChild(leftPhongSphere);

    const rightPbrSphere = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, pbrMat);
    rightPbrSphere.setPosition(3.8, 1.5, 0);
    rightPbrSphere.castShadow = true;
    rightPbrSphere.receiveShadow = true;
    scene.addChild(rightPbrSphere);
};

const loadSuzanne = (redGPUContext, scene) => {
    new RedGPU.GLTFLoader(
        redGPUContext,
        'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Suzanne/glTF/Suzanne.gltf',
        (result) => {
            const mesh = result.resultMesh;
            mesh.setCastShadowRecursively(true);
            mesh.setReceiveShadowRecursively(true);
            scene.addChild(mesh);

            // [KO] 첫 프레임 월드 행렬 갱신 후 실제 바운딩 크기를 좌/우 구체(지름 2.6)와 정확히 일치시킴
            // [EN] Normalize model size to match the left/right spheres (diameter 2.6) after first-frame matrix update
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    const bounds = mesh.combinedBoundingAABB;
                    const maxDim = Math.max(bounds.xSize, bounds.ySize, bounds.zSize);
                    if (Number.isFinite(maxDim) && maxDim > 0) {
                        const scale = 2.6 / maxDim;
                        mesh.setScale(scale, scale, scale);
                        mesh.setPosition(
                            -bounds.centerX * scale,
                            -bounds.minY * scale,
                            -bounds.centerZ * scale
                        );
                    }
                });
            });
        },
        RedGPUExampleHelper.loadingProgressInfoHandler
    );
};

const renderTestPane = (redGPUContext, scene, hemisphereLight, ambientLight, directionalLight) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const hemiConfig = {
                enabled: true,
                skyColor: {r: hemisphereLight.skyColor.r, g: hemisphereLight.skyColor.g, b: hemisphereLight.skyColor.b},
                groundColor: {
                    r: hemisphereLight.groundColor.r,
                    g: hemisphereLight.groundColor.g,
                    b: hemisphereLight.groundColor.b
                },
            };

            const hemiFolder = pane.addFolder({title: 'HemisphereLight', expanded: true});
            hemiFolder.addBinding(hemiConfig, 'enabled').on('change', (ev) => {
                scene.lightManager.hemisphereLight = ev.value ? hemisphereLight : null;
            });
            hemiFolder.addBinding(hemiConfig, 'skyColor', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                hemisphereLight.skyColor.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            hemiFolder.addBinding(hemiConfig, 'groundColor', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                hemisphereLight.groundColor.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            hemiFolder.addBinding(hemisphereLight, 'lux', {min: 0, max: 50000, step: 500});
            hemiFolder.addBinding(hemisphereLight, 'elevation', {min: -90, max: 90, step: 1});
            hemiFolder.addBinding(hemisphereLight, 'azimuth', {min: -180, max: 180, step: 1});

            const ambConfig = {
                enabled: false,
                color: {r: ambientLight.color.r, g: ambientLight.color.g, b: ambientLight.color.b},
            };

            const ambFolder = pane.addFolder({title: 'AmbientLight (Compare)', expanded: true});
            ambFolder.addBinding(ambConfig, 'enabled').on('change', (ev) => {
                ambientLight.intensityMultiplier = ev.value ? 1 : 0;
                scene.lightManager.ambientLight = ambientLight;
            });
            ambFolder.addBinding(ambConfig, 'color', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                ambientLight.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            ambFolder.addBinding(ambientLight, 'lux', {min: 0, max: 50000, step: 500});

            const dirConfig = {
                enabled: true,
                color: {r: directionalLight.color.r, g: directionalLight.color.g, b: directionalLight.color.b},
            };

            const dirFolder = pane.addFolder({title: 'DirectionalLight', expanded: true});
            dirFolder.addBinding(dirConfig, 'enabled').on('change', (ev) => {
                if (ev.value) {
                    if (!scene.lightManager.directionalLights.includes(directionalLight)) {
                        scene.lightManager.addDirectionalLight(directionalLight);
                    }
                } else {
                    scene.lightManager.removeDirectionalLight(directionalLight);
                }
            });
            dirFolder.addBinding(dirConfig, 'color', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                directionalLight.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            dirFolder.addBinding(directionalLight, 'lux', {min: 0, max: 200000, step: 1000});
            dirFolder.addBinding(directionalLight, 'elevation', {min: -90, max: 90, step: 1});
            dirFolder.addBinding(directionalLight, 'azimuth', {min: -180, max: 180, step: 1});
        }
    });
};
