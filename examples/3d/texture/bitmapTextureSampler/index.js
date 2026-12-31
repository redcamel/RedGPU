import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Bitmap Texture Sampler 예제
 * [EN] Bitmap Texture Sampler example
 *
 * [KO] 비트맵 텍스처 샘플러의 필터링(min, mag, mipmap), 주소 모드(addressModeU, addressModeV), 이방성 필터링(maxAnisotropy) 옵션을 시연합니다.
 * [EN] Demonstrates filtering (min, mag, mipmap), address modes (addressModeU, addressModeV), and anisotropic filtering (maxAnisotropy) options of a bitmap texture sampler.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 9.5;
        controller.tilt = -16;
        controller.centerY = 0.3;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 3500);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.85;
        redGPUContext.addView(view);

        // [KO] 공유 텍스처·샘플러 생성 (근거리 박스 + 원거리 예각 바닥에 동시 적용)
        // [EN] Create shared texture & sampler applied to both near cube and oblique distance runway
        const diffuseTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/UV_Grid_Sm.jpg');
        const sharedSampler = new RedGPU.Resource.Sampler(redGPUContext, {
            addressModeU: 'repeat',
            addressModeV: 'repeat'
        });

        // [KO] 근거리 확대(magFilter) 및 래핑(addressMode) 확인용 중앙 큐브 (바닥 밀착)
        // [EN] Central cube resting on floor for inspecting magnification (magFilter) and wrapping (addressMode)
        const boxMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, diffuseTexture);
        boxMaterial.diffuseTextureSampler = sharedSampler;
        boxMaterial.textureScale = [2, 2];

        const boxMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2.8, 2.8, 2.8),
            boxMaterial
        );
        boxMesh.y = 0;
        scene.addChild(boxMesh);

        // [KO] 원거리 예각(minFilter · mipmapFilter · useMipmap · maxAnisotropy) 체감용 무한 수평 바닥
        // [EN] Expansive horizontal floor for inspecting minFilter, mipmapFilter, useMipmap, and maxAnisotropy
        const floorTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/texture/crate.png');
        const floorMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, floorTexture);
        floorMaterial.diffuseTextureSampler = sharedSampler;
        floorMaterial.textureScale = [400, 400];

        const floorMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Plane(redGPUContext, 1200, 1200),
            floorMaterial
        );
        floorMesh.rotationX = -90;
        floorMesh.y = -1.4;
        floorMesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
        scene.addChild(floorMesh);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            boxMesh.rotationY += 0.12;
        });

        renderTestPane(redGPUContext, diffuseTexture, floorTexture, sharedSampler);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, texture, floorTexture, sampler) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                enableAnisotropy: ''
            };

            let maxAnisotropyBinding;

            const updateAnisotropyState = () => {
                const valid = sampler.isAnisotropyValid;

                if (!valid) {
                    sampler.maxAnisotropy = 1;
                    if (maxAnisotropyBinding) maxAnisotropyBinding.disabled = true;
                } else {
                    if (maxAnisotropyBinding) maxAnisotropyBinding.disabled = false;
                }

                state.enableAnisotropy = valid
                    ? 'enabled.'
                    : "disabled: Filters must be 'linear'.";

                pane.refresh();
            };

            const textureFolder = pane.addFolder({title: 'Texture Option', expanded: true});
            textureFolder.addBinding(texture, 'useMipmap').on('change', (ev) => {
                floorTexture.useMipmap = ev.value;
            });

            const samplerFolder = pane.addFolder({title: 'Sampler Option', expanded: true});
            const filterOptions = {
                Nearest: 'nearest',
                Linear: 'linear'
            };
            const addressOptions = {
                ClampToEdge: 'clamp-to-edge',
                Repeat: 'repeat',
                Mirror: 'mirror-repeat'
            };

            samplerFolder.addBinding(sampler, 'minFilter', {options: filterOptions}).on('change', updateAnisotropyState);
            samplerFolder.addBinding(sampler, 'magFilter', {options: filterOptions}).on('change', updateAnisotropyState);
            samplerFolder.addBinding(sampler, 'mipmapFilter', {options: filterOptions}).on('change', updateAnisotropyState);
            samplerFolder.addBinding(sampler, 'addressModeU', {options: addressOptions});
            samplerFolder.addBinding(sampler, 'addressModeV', {options: addressOptions});

            maxAnisotropyBinding = samplerFolder.addBinding(sampler, 'maxAnisotropy', {
                min: 1,
                max: 16,
                step: 1
            });

            samplerFolder.addBinding(state, 'enableAnisotropy', {
                view: 'text',
                disabled: true
            });

            updateAnisotropyState();
        }
    });
};
