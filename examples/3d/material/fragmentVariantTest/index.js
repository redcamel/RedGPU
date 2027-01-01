import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Shader Variant Caching 예제
 * [EN] Shader Variant Caching Example
 *
 * [KO] PhongMaterial에 바인딩된 텍스처 조합에 따라 프래그먼트 셰이더 베리언트가 동적으로 분기·캐싱되는 과정을 실시간 활성 베리언트 배지와 함께 시연합니다.
 * [EN] Demonstrates dynamic fragment shader variant branching and caching in PhongMaterial based on active texture combinations, with a live active variant badge.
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

const formatVariantBadge = (variant, featureCount, cachedCount, status) => {
    const displayKey = variant === 'none'
        ? 'basic (none)'
        : variant.split('+').join(' + ');
    return (
        `<div style="white-space:nowrap;text-align:center;line-height:1.5;padding:0 16px;">` +
        `<div style="font-size:20px;"><span style="color:#9ca3af;font-weight:400;">variant </span><span style="color:#ffffff;font-weight:700;">${displayKey}</span></div>` +
        `<div style="font-size:18px;margin-top:4px;">` +
        `<span style="color:#9ca3af;font-weight:400;">features </span><span style="color:#ffffff;font-weight:700;">${featureCount}/6</span>` +
        `<span style="color:#6b7280;">  ·  </span>` +
        `<span style="color:#9ca3af;font-weight:400;">cached </span><span style="color:#ffffff;font-weight:700;">${cachedCount}</span>` +
        `<span style="color:#6b7280;">  ·  </span>` +
        `<span style="color:#ffffff;font-weight:700;">${status}</span>` +
        `</div>` +
        `</div>`
    );
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.4;
        controller.tilt = -8;
        controller.pan = 0;
        controller.centerX = 0;
        controller.centerY = 0;
        controller.speedDistance = 0.25;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 24000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 3200);
        view.skybox.blur = 0.92;
        redGPUContext.addView(view);

        // [KO] PhongMaterial 텍스처 베리언트 차이를 선명하게 드러내는 스튜디오 3점 조명
        // [EN] 3-point studio lighting to clearly showcase PhongMaterial texture variants
        const hemiLight = new RedGPU.Light.HemisphereLight('#dce8ff', '#3d2e28', 12000);
        scene.lightManager.hemisphereLight = hemiLight;

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.color.setColorByHEX('#fff6eb');
        directionalLight.lux = 52000;
        directionalLight.elevation = 50;
        directionalLight.azimuth = 38;
        scene.lightManager.addDirectionalLight(directionalLight);

        const rimLight = new RedGPU.Light.PointLight();
        rimLight.setPosition(-6, 4, -5);
        rimLight.color.setColorByHEX('#78b4ff');
        rimLight.radius = 24;
        rimLight.intensity = 30;
        scene.lightManager.addPointLight(rimLight);

        // [KO] 텍스처 조합별 셰이더 베리언트 확인을 위한 중앙 히어로 스피어
        // [EN] Central hero sphere for inspecting shader variants per texture combination
        const geometry = new RedGPU.Primitive.Sphere(redGPUContext, 2.0, 48, 48);
        const material = new RedGPU.Material.PhongMaterial(redGPUContext, '#60a5fa');
        material.shininess = 48;
        material.specularStrength = 1.8;
        material.emissiveStrength = 1.5;

        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        mesh.setPosition(0, 0.25, 0);
        mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
        scene.addChild(mesh);

        // [KO] 현재 활성 프래그먼트 셰이더 베리언트를 실시간 표시하는 미니멀 3D 텍스트
        // [EN] Minimal 3D text displaying the currently active fragment shader variant in real time
        const variantBadge = new RedGPU.Display.TextField3D(redGPUContext);
        variantBadge.text = formatVariantBadge('none', 0, 1, 'Initialized');
        variantBadge.fontSize = 22;
        variantBadge.worldSize = 0.44;
        variantBadge.setPosition(0, -2.32, 0.1);
        scene.addChild(variantBadge);

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaSec = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            if (deltaSec > 0) {
                mesh.rotationY += 16 * deltaSec;
            }
        });

        renderTestPane(redGPUContext, material, variantBadge);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, material, variantBadge) => {
    const textures = Object.fromEntries(
        Object.entries(texturePaths).map(([key, path]) => [
            key,
            new RedGPU.Resource.BitmapTexture(redGPUContext, path),
        ])
    );

    const shaderVariantGenerator = material.gpuRenderInfo?.fragmentShaderSourceVariant || null;
    const textureKeys = ['useDiffuse', 'useAlpha', 'useAo', 'useSpecular', 'useNormal', 'useEmissive'];

    const getCurrentVariant = () => {
        const shaderModuleLabel = material.gpuRenderInfo?.fragmentShaderModule?.label;
        if (shaderModuleLabel) {
            const labelParts = shaderModuleLabel.split('_');
            return labelParts[labelParts.length - 1] || 'none';
        }
        return 'none';
    };

    const getCachedCount = () => (
        shaderVariantGenerator ? shaderVariantGenerator.getCachedVariants().length : 0
    );

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const params = {
                cachedVariants: getCachedCount(),
                currentVariant: 'none',
                cacheStatus: 'Initialized',
                showVariantBadge: true,
                useDiffuse: false,
                useAlpha: false,
                useAo: false,
                useSpecular: false,
                useNormal: false,
                useEmissive: false,
            };

            const syncVariantInfo = (prevCount, forcedStatus = null) => {
                const currentVariant = getCurrentVariant();
                const nextCount = getCachedCount();
                const featureCount = currentVariant === 'none' ? 0 : currentVariant.split('+').length;
                const status = forcedStatus || (nextCount > prevCount ? 'New Variant' : 'Cache Hit');

                params.cachedVariants = nextCount;
                params.currentVariant = currentVariant;
                params.cacheStatus = status;

                variantBadge.text = formatVariantBadge(currentVariant, featureCount, nextCount, status);
                pane.refresh();
            };

            const applyPreset = (activeList, forcedStatus = null) => {
                const prevCount = getCachedCount();
                textureKeys.forEach((key) => {
                    const textureType = key.replace('use', '').toLowerCase();
                    const enabled = activeList.includes(textureType);
                    params[key] = enabled;
                    material[`${textureType}Texture`] = enabled ? textures[textureType] : null;
                });
                material.cutOff = activeList.includes('alpha') ? 0.5 : 0.0;
                syncVariantInfo(prevCount, forcedStatus);
            };

            const variantFolder = pane.addFolder({title: 'Variant Information', expanded: true});
            variantFolder.addBinding(params, 'cachedVariants', {readonly: true, format: (v) => `${Math.round(v)}`});
            variantFolder.addBinding(params, 'currentVariant', {readonly: true});
            variantFolder.addBinding(params, 'cacheStatus', {readonly: true});
            variantFolder.addBinding(params, 'showVariantBadge').on('change', (ev) => {
                variantBadge.visible = ev.value;
            });

            const textureFolder = pane.addFolder({title: 'Texture Variants', expanded: true});
            textureKeys.forEach((key) => {
                textureFolder.addBinding(params, key).on('change', (ev) => {
                    const prevCount = getCachedCount();
                    const textureType = key.replace('use', '').toLowerCase();
                    material[`${textureType}Texture`] = ev.value ? textures[textureType] : null;
                    if (textureType === 'alpha') {
                        material.cutOff = ev.value ? 0.5 : 0.0;
                    }
                    syncVariantInfo(prevCount);
                });
            });

            const presetFolder = pane.addFolder({title: 'Presets', expanded: true});
            presetFolder.addButton({title: 'Clear All Textures'}).on('click', () => applyPreset([]));
            presetFolder.addButton({title: 'Diffuse + Normal'}).on('click', () => applyPreset(['diffuse', 'normal']));
            presetFolder.addButton({title: 'Apply All Textures'}).on('click', () => (
                applyPreset(['diffuse', 'alpha', 'ao', 'specular', 'normal', 'emissive'])
            ));

            applyPreset(['diffuse', 'alpha', 'ao', 'specular', 'normal', 'emissive'], 'Initialized');
        }
    });
};
