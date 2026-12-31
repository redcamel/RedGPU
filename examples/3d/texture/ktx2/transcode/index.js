import * as RedGPU from 'redgpu';
import RedGPUExampleHelper from '@redgpu/example-helper';
import {createKTX2TestTile, layoutKTX2Grid} from '../createKTX2TestTile.js?t=1798688084280';

/**
 * [KO] KTX2 Transcode 예제
 * [EN] KTX2 Transcode example
 *
 * [KO] Basis Universal(ETC1S, UASTC) 기반 KTX2 텍스처의 런타임 GPU 타겟 트랜스코딩을 시연합니다.
 * [EN] Demonstrates runtime GPU target transcoding for Basis Universal (ETC1S, UASTC) KTX2 textures.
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

        // [KO] Basis Universal ETC1S / UASTC 런타임 트랜스코딩 텍스처 리스트
        // [EN] Basis Universal ETC1S / UASTC runtime transcoding texture list
        const BASE_URL = 'https://redcamel.github.io/testAsset/ktx2TestImages/';
        const testKTX2Files = [
            {path: BASE_URL + 'alpha_simple_basis.ktx2'},
            {path: BASE_URL + 'camera_camera_BaseColor_basis.ktx2'},
            {path: BASE_URL + 'color_grid_basis.ktx2'},
            {path: BASE_URL + 'color_grid_zstd.ktx2'},
            {path: BASE_URL + 'cyan_rgb_reference_basis.ktx2'},
            {path: BASE_URL + 'etc1s_Iron_Bars_001_normal.ktx2'},
            {path: BASE_URL + 'FlightHelmet_baseColor_basis.ktx2'},
            {path: BASE_URL + 'kodim17_basis.ktx2'},
            {path: BASE_URL + 'ktx_document_basis.ktx2'},
            {path: BASE_URL + 'StainedGlassLamp_basis.ktx2'}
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
