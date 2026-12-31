import * as RedGPU from 'redgpu';
import RedGPUExampleHelper from '@redgpu/example-helper';
import {createKTX2TestTile, layoutKTX2Grid} from '../createKTX2TestTile.js?t=1798688084280';

/**
 * [KO] KTX2 ZSTD 예제
 * [EN] KTX2 ZSTD example
 *
 * [KO] Zstandard(ZSTD) 슈퍼압축 및 UASTC/블록 압축 KTX2 텍스처 로딩을 시연합니다.
 * [EN] Demonstrates loading Zstandard (ZSTD) supercompressed and UASTC/block-compressed KTX2 textures.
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

        // [KO] ZSTD 슈퍼압축 및 UASTC / BC 2D KTX2 텍스처 리스트
        // [EN] ZSTD supercompressed and UASTC / BC 2D KTX2 texture list
        const BASE_URL = 'https://redcamel.github.io/testAsset/ktx2TestImages/';
        const testKTX2Files = [
            {path: BASE_URL + 'camera_camera_BaseColor_uastc.ktx2'},
            {path: BASE_URL + 'ccwn2c08.ktx2'},
            {path: BASE_URL + 'CesiumLogoFlat.ktx2'},
            {path: BASE_URL + 'cimg5293_uastc.ktx2'},
            {path: BASE_URL + 'cimg5293_uastc_zstd.ktx2'},
            {path: BASE_URL + 'color_grid_uastc.ktx2'},
            {path: BASE_URL + 'color_grid_uastc_zstd.ktx2'},
            {path: BASE_URL + 'g03n2c08.ktx2'},
            {path: BASE_URL + 'hűtő.ktx2'},
            {path: BASE_URL + 'hűtő_zstd.ktx2'},
            {path: BASE_URL + 'ktx_app-u.ktx2'},
            {path: BASE_URL + 'ktx_document_uastc_rdo4_zstd5.ktx2'},
            {path: BASE_URL + 'orient-down-metadata-u.ktx2'},
            {path: BASE_URL + 'orient-up-metadata.ktx2'},
            {path: BASE_URL + 'orient-up-metadata-u.ktx2'},
            {path: BASE_URL + 'pattern_02_bc2.ktx2'},
            {path: BASE_URL + 'StainedGlassLamp_base.ktx2'},
            {path: BASE_URL + 'StainedGlassLamp_normal.ktx2'},
            {path: BASE_URL + 'tbrn2c08.ktx2'},
            {path: BASE_URL + 'tbyn3p08.ktx2'},
            {path: BASE_URL + 'tm3n3p02.ktx2'},
            {path: BASE_URL + 'uastc_Iron_Bars_001_normal.ktx2'},
            {path: BASE_URL + 'نَسِيج.ktx2'},
            {path: BASE_URL + 'نَسِيج_zstd.ktx2'},
            {path: BASE_URL + 'テクスチャ.ktx2'},
            {path: BASE_URL + 'テクスチャ_zstd.ktx2'},
            {path: BASE_URL + '质地.ktx2'},
            {path: BASE_URL + '质地_zstd.ktx2'},
            {path: BASE_URL + '조직.ktx2'},
            {path: BASE_URL + '조직_zstd.ktx2'}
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
