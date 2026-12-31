import * as RedGPU from 'redgpu';
import RedGPUExampleHelper from '@redgpu/example-helper';
import {createKTX2TestTile, layoutKTX2Grid} from '../createKTX2TestTile.js?t=1798688084280';

/**
 * [KO] KTX2 ArrayCube3D 예제
 * [EN] KTX2 ArrayCube3D example
 *
 * [KO] 3D Volume, 2D Array, Cubemap 구조의 KTX2 텍스처 로딩 및 렌더링을 시연합니다.
 * [EN] Demonstrates loading and rendering of 3D Volume, 2D Array, and Cubemap KTX2 textures.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.speedDistance = 1.0;
        controller.tilt = -0.6;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 16000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.85;
        redGPUContext.addView(view);

        // [KO] 3D Volume / Texture Array / Cubemap KTX2 텍스처 리스트
        // [EN] 3D Volume / Texture Array / Cubemap KTX2 texture list
        const BASE_URL = 'https://redcamel.github.io/testAsset/ktx2TestImages/';
        const testKTX2Files = [
            {path: BASE_URL + '3dtex_1_reference_u.ktx2'},
            {path: BASE_URL + '3dtex_7_reference_u.ktx2'},
            {path: BASE_URL + 'arraytex_1_reference_u.ktx2'},
            {path: BASE_URL + 'arraytex_7_mipmap_reference_u.ktx2'},
            {path: BASE_URL + 'arraytex_7_reference_u.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x6_3dtex_7.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x6_arraytex_7_mipmap.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x6_arraytex_7.ktx2'},
            {path: BASE_URL + 'astc_ldr_cubemap_6x6.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_cubemap_6x6.ktx2'},
            {path: BASE_URL + 'cubemap_goldengate_uastc_rdo4_zstd5_rd.ktx2'},
            {path: BASE_URL + 'cubemap_yokohama_basis_rd.ktx2'},
            {path: BASE_URL + 'skybox_zstd.ktx2'},
            {path: BASE_URL + 'skybox.ktx2'},
            {path: BASE_URL + 'texturearray_astc_8x8_unorm.ktx2'},
            {path: BASE_URL + 'texturearray_bc3_unorm.ktx2'},
            {path: BASE_URL + 'texturearray_etc2_unorm.ktx2'}
        ];

        const geometry = new RedGPU.Primitive.Plane(redGPUContext, 2.5, 2.5);
        const linearSampler = new RedGPU.Resource.Sampler(redGPUContext, {
            magFilter: 'linear',
            minFilter: 'linear',
            mipmapFilter: 'linear'
        });

        const tiles = testKTX2Files.map((item) => createKTX2TestTile(redGPUContext, scene, geometry, linearSampler, item));
        layoutKTX2Grid(view, controller, tiles, {spacingY: 9.4, tileBottom: 6.2});

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext);
};
