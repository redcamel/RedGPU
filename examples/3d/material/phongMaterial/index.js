import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] PhongMaterial 예제
 * [EN] PhongMaterial Example
 *
 * [KO] Phong 조명 모델 기반 PhongMaterial의 색상, 광택(shininess), 노멀 스케일 및 6종 텍스처 맵 제어를 클로즈업 스튜디오 구도로 시연합니다.
 * [EN] Demonstrates color, shininess, normalScale, and 6 texture map controls of PhongMaterial in a close-up studio showcase.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const texturePaths = {
    diffuse: '../../../assets/phongMaterial/test_diffuseMap.jpg',
    alpha: '../../../assets/phongMaterial/test_alphaMap.png',
    ao: '../../../assets/phongMaterial/test_aoMap.jpg',
    normal: '../../../assets/phongMaterial/test_normalMap.jpg',
    emissive: '../../../assets/phongMaterial/test_emissiveMap.jpg',
    specular: '../../../assets/phongMaterial/test_specularMap.jpg',
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 11.4;
        controller.tilt = -12;
        controller.pan = 0;
        controller.centerX = 0.7;
        controller.centerY = 0.0;
        controller.speedDistance = 0.2;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 24000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 3200);
        view.skybox.blur = 0.92;
        redGPUContext.addView(view);

        // [KO] PhongMaterial 전 면의 입체감과 노멀/스페큘러 디테일을 살리는 스튜디오 3점 조명
        // [EN] 3-point studio lighting tailored for PhongMaterial normal and specular detail
        const hemiLight = new RedGPU.Light.HemisphereLight('#dce8ff', '#3d2e28', 12000);
        scene.lightManager.hemisphereLight = hemiLight;

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.color.setColorByHEX('#fff6eb');
        directionalLight.lux = 52000;
        directionalLight.elevation = 50;
        directionalLight.azimuth = 38;
        scene.lightManager.addDirectionalLight(directionalLight);

        const rimLight = new RedGPU.Light.PointLight();
        rimLight.setPosition(-7, 4, -5);
        rimLight.color.setColorByHEX('#78b4ff');
        rimLight.radius = 24;
        rimLight.intensity = 30;
        scene.lightManager.addPointLight(rimLight);

        const textures = Object.fromEntries(
            Object.entries(texturePaths).map(([key, path]) => [
                key,
                new RedGPU.Resource.BitmapTexture(redGPUContext, path),
            ])
        );

        const material = new RedGPU.Material.PhongMaterial(redGPUContext);
        material.diffuseTexture = textures.diffuse;
        material.normalTexture = textures.normal;
        material.cutOff = 0.1;

        // [KO] 단일 PhongMaterial 인스턴스를 공유하는 6종 프리미티브를 3x2 스튜디오 그리드로 배치
        // [EN] Arrange 6 primitive meshes sharing a single PhongMaterial in a 3x2 studio grid
        const meshSpecs = [
            {geom: new RedGPU.Primitive.Sphere(redGPUContext, 1.32, 36, 36), pos: [-3.6, 1.65, 0]},
            {geom: new RedGPU.Primitive.Box(redGPUContext, 2.1, 2.1, 2.1, 8, 8, 8), pos: [0, 1.65, 0]},
            {geom: new RedGPU.Primitive.TorusKnot(redGPUContext, 0.92, 0.28, 128, 32), pos: [3.6, 1.65, 0]},
            {geom: new RedGPU.Primitive.Torus(redGPUContext, 1.05, 0.36, 32, 48), pos: [-3.6, -1.65, 0], rotX: 62},
            {geom: new RedGPU.Primitive.Cylinder(redGPUContext, 1.05, 1.05, 2.35, 36, 2), pos: [0, -1.65, 0]},
            {
                geom: new RedGPU.Primitive.Plane(redGPUContext, 2.35, 2.35, 8, 8),
                pos: [3.6, -1.65, 0],
                doubleSided: true
            },
        ];

        const meshes = meshSpecs.map(({geom, pos, rotX, doubleSided}) => {
            const mesh = new RedGPU.Display.Mesh(redGPUContext, geom, material);
            mesh.setPosition(...pos);
            if (rotX) mesh.rotationX = rotX;
            if (doubleSided) mesh.primitiveState.cullMode = 'none';
            scene.addChild(mesh);
            return mesh;
        });

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const rotY = time * 0.022;
            for (let i = 0; i < meshes.length; i++) {
                meshes[i].rotationY = rotY;
            }
        });

        renderTestPane(redGPUContext, material, textures);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, material, textures) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const defaultState = {
                color: {r: material.color.r, g: material.color.g, b: material.color.b},
                emissiveColor: {r: material.emissiveColor.r, g: material.emissiveColor.g, b: material.emissiveColor.b},
                specularColor: {r: material.specularColor.r, g: material.specularColor.g, b: material.specularColor.b},
                opacity: material.opacity,
                cutOff: material.cutOff,
                aoStrength: material.aoStrength,
                emissiveStrength: material.emissiveStrength,
                specularStrength: material.specularStrength,
                shininess: material.shininess,
                normalScale: material.normalScale,
            };

            const params = {
                color: {...defaultState.color},
                emissiveColor: {...defaultState.emissiveColor},
                specularColor: {...defaultState.specularColor},
                useDiffuse: Boolean(material.diffuseTexture),
                useAlpha: Boolean(material.alphaTexture),
                useAo: Boolean(material.aoTexture),
                useSpecular: Boolean(material.specularTexture),
                useNormal: Boolean(material.normalTexture),
                useEmissive: Boolean(material.emissiveTexture),
            };

            const colorFolder = pane.addFolder({title: 'Colors', expanded: true});
            const colorBinding = colorFolder.addBinding(params, 'color', {
                picker: 'inline',
                view: 'color',
                expanded: false
            }).on('change', (ev) => {
                const {r, g, b} = ev.value;
                material.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            colorFolder.addBinding(params, 'emissiveColor', {
                picker: 'inline',
                view: 'color',
                expanded: false
            }).on('change', (ev) => {
                const {r, g, b} = ev.value;
                material.emissiveColor.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            colorFolder.addBinding(params, 'specularColor', {
                picker: 'inline',
                view: 'color',
                expanded: false
            }).on('change', (ev) => {
                const {r, g, b} = ev.value;
                material.specularColor.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });

            pane.addBinding(material, 'opacity', {min: 0, max: 1, step: 0.01});

            const propertiesFolder = pane.addFolder({title: 'Properties', expanded: true});
            propertiesFolder.addBinding(material, 'cutOff', {min: 0, max: 0.99, step: 0.01});
            propertiesFolder.addBinding(material, 'aoStrength', {min: 0, max: 5, step: 0.01});
            propertiesFolder.addBinding(material, 'emissiveStrength', {min: 0, max: 3, step: 0.01});
            propertiesFolder.addBinding(material, 'specularStrength', {min: 0, max: 20, step: 0.01});
            propertiesFolder.addBinding(material, 'shininess', {min: 0, max: 128, step: 1});
            propertiesFolder.addBinding(material, 'normalScale', {min: 0, max: 2, step: 0.01});

            const syncUIState = () => {
                colorBinding.disabled = params.useDiffuse;
                colorBinding.refresh();
            };

            const textureKeys = ['useDiffuse', 'useAlpha', 'useAo', 'useSpecular', 'useNormal', 'useEmissive'];
            const textureFolder = pane.addFolder({title: 'Texture Maps', expanded: true});
            textureKeys.forEach((key) => {
                textureFolder.addBinding(params, key).on('change', (ev) => {
                    const textureType = key.replace('use', '').toLowerCase();
                    material[`${textureType}Texture`] = ev.value ? textures[textureType] : null;
                    if (key === 'useDiffuse' || key === 'useAlpha') syncUIState();
                });
            });
            syncUIState();

            pane.addButton({title: 'Reset All'}).on('click', () => {
                params.color = {...defaultState.color};
                params.emissiveColor = {...defaultState.emissiveColor};
                params.specularColor = {...defaultState.specularColor};

                material.color.setColorByRGB(defaultState.color.r, defaultState.color.g, defaultState.color.b);
                material.emissiveColor.setColorByRGB(defaultState.emissiveColor.r, defaultState.emissiveColor.g, defaultState.emissiveColor.b);
                material.specularColor.setColorByRGB(defaultState.specularColor.r, defaultState.specularColor.g, defaultState.specularColor.b);

                material.opacity = defaultState.opacity;
                material.cutOff = defaultState.cutOff;
                material.aoStrength = defaultState.aoStrength;
                material.emissiveStrength = defaultState.emissiveStrength;
                material.specularStrength = defaultState.specularStrength;
                material.shininess = defaultState.shininess;
                material.normalScale = defaultState.normalScale;

                textureKeys.forEach((key) => {
                    const isDefaultActive = key === 'useDiffuse' || key === 'useNormal';
                    params[key] = isDefaultActive;
                    const textureType = key.replace('use', '').toLowerCase();
                    material[`${textureType}Texture`] = isDefaultActive ? textures[textureType] : null;
                });

                syncUIState();
                pane.refresh();
            });
        }
    });
};
