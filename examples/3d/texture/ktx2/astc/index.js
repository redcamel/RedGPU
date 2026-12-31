import * as RedGPU from 'redgpu';
import RedGPUExampleHelper from '@redgpu/example-helper';
import {createKTX2TestTile, layoutKTX2Grid} from '../createKTX2TestTile.js?t=1798688084280';

/**
 * [KO] KTX2 ASTC 예제
 * [EN] KTX2 ASTC example
 *
 * [KO] 다양한 블록 크기의 ASTC 압축 KTX2 텍스처 로딩 및 하드웨어/폴백 디코딩을 시연합니다.
 * [EN] Demonstrates loading and hardware/fallback decoding of ASTC-compressed KTX2 textures across various block sizes.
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

        // [KO] ASTC 압축 KTX2 텍스처 리스트
        // [EN] ASTC-compressed KTX2 texture list
        const BASE_URL = 'https://redcamel.github.io/testAsset/ktx2TestImages/';
        const testKTX2Files = [
            {path: BASE_URL + 'threejs_samples/2d_astc4x4.ktx2'},
            {path: BASE_URL + 'astc_ldr_4x4_FlightHelmet_baseColor.ktx2'},
            {path: BASE_URL + 'astc_ldr_5x4_Iron_Bars_001_normal.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x5_FlightHelmet_baseColor.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x6_3dtex_7.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x6_Iron_Bars_001_normal.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x6_arraytex_7.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x6_arraytex_7_mipmap.ktx2'},
            {path: BASE_URL + 'astc_ldr_6x6_posx.ktx2'},
            {path: BASE_URL + 'astc_ldr_8x6_FlightHelmet_baseColor.ktx2'},
            {path: BASE_URL + 'astc_ldr_8x8_FlightHelmet_baseColor.ktx2'},
            {path: BASE_URL + 'astc_ldr_10x5_FlightHelmet_baseColor.ktx2'},
            {path: BASE_URL + 'astc_ldr_12x10_FlightHelmet_baseColor.ktx2'},
            {path: BASE_URL + 'astc_ldr_12x12_FlightHelmet_baseColor.ktx2'},
            {path: BASE_URL + 'astc_ldr_cubemap_6x6.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_4x4_posx.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_6x5_posx.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_6x6_kodim17_fast.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_6x6_kodim17_fastest.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_6x6_kodim17_medium.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_6x6_posx.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_6x6_posy.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_6x6_posz.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_8x6_posx.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_8x8_posx.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_10x5_posx.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_12x10_posx.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_12x12_posx.ktx2'},
            {path: BASE_URL + 'astc_mipmap_ldr_cubemap_6x6.ktx2'}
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
