import * as RedGPU from 'redgpu';
import RedGPUExampleHelper from '@redgpu/example-helper';
import {createKTX2TestTile, layoutKTX2Grid} from '../createKTX2TestTile.js?t=1798688084280';

/**
 * [KO] KTX2 Basic 예제
 * [EN] KTX2 Basic example
 *
 * [KO] 다양한 포맷(RGBA8, RGBA16, RGBA32, RGB9E5, R11G11B10, ASTC, ETC, BC, BasisU)의 표준 KTX2 2D 텍스처 로딩을 시연합니다.
 * [EN] Demonstrates loading standard 2D KTX2 textures across various formats (RGBA8, RGBA16, RGBA32, RGB9E5, R11G11B10, ASTC, ETC, BC, BasisU).
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.tilt = 0;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr', 16000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.85;
        redGPUContext.addView(view);

        // [KO] 표준 2D KTX2 텍스처 포맷 리스트
        // [EN] Standard 2D KTX2 texture format list
        const BASE_URL = 'https://redcamel.github.io/testAsset/ktx2TestImages/threejs_samples/';
        const testKTX2Files = [
            {path: BASE_URL + '2d_rgba8.ktx2'},
            {path: BASE_URL + '2d_rgba8_linear.ktx2'},
            {path: BASE_URL + '2d_rgba16_linear.ktx2'},
            {path: BASE_URL + '2d_rgba16unorm_linear.ktx2'},
            {path: BASE_URL + '2d_rgba32_linear.ktx2'},
            {path: BASE_URL + '2d_rgb9e5_linear.ktx2'},
            {path: BASE_URL + '2d_r11g11b10_linear.ktx2'},
            {path: BASE_URL + '2d_astc4x4.ktx2'},
            {path: BASE_URL + '2d_etc1.ktx2'},
            {path: BASE_URL + '2d_etc2.ktx2'},
            {path: BASE_URL + '2d_bc1.ktx2'},
            {path: BASE_URL + '2d_bc3.ktx2'},
            {path: BASE_URL + '2d_bc4.ktx2'},
            {path: BASE_URL + '2d_bc5.ktx2'},
            {path: BASE_URL + '2d_bc7.ktx2'},
            {path: BASE_URL + '2d_etc1s.ktx2'},
            {path: BASE_URL + '2d_uastc.ktx2'},
            {path: BASE_URL + '2d_uastc_hdr4x4.ktx2'}
        ];

        const geometry = new RedGPU.Primitive.Plane(redGPUContext, 2.5, 2.5);
        const linearSampler = new RedGPU.Resource.Sampler(redGPUContext, {
            magFilter: 'linear',
            minFilter: 'linear',
            mipmapFilter: 'linear'
        });

        const tiles = testKTX2Files.map((item) => createKTX2TestTile(redGPUContext, scene, geometry, linearSampler, item));
        layoutKTX2Grid(view, controller, tiles, {spacingY: 7.6, tileBottom: 4.5});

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
