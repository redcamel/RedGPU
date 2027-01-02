import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] DataTexture - Basic (프로시저럴 생성 & 리사이즈) 예제
 * [EN] DataTexture - Basic (Procedural Generation & Resize) Example
 *
 * [KO] 이미지 파일 없이 순수 Uint8Array로 DataTexture를 생성하고 BitmapMaterial · PhongMaterial · PBRMaterial 3종에 동시 바인딩하여 resize()와 필터 전환을 비교합니다.
 * [EN] Creates a DataTexture directly from a pure Uint8Array and binds it simultaneously to BitmapMaterial, PhongMaterial, and PBRMaterial to compare resize() and sampler filter modes.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 10.4;
        controller.tilt = -14;
        controller.pan = 0;
        controller.centerY = -0.15;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.direction = [-0.6, -1.0, -0.8];
        directionalLight.intensity = 1.6;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.9;
        redGPUContext.addView(view);

        const state = {
            pattern: 'Checker LUT',
            resolution: 128,
            filter: 'linear',
            cells: 8,
            rotate: true,
        };

        // [KO] 순수 Uint8Array 수치 데이터로 DataTexture 생성
        // [EN] Create a DataTexture directly from a pure Uint8Array numeric buffer
        let pixels = new Uint8Array(state.resolution * state.resolution * 4);
        fillProceduralPixels(pixels, state.resolution, state.pattern, state.cells);

        const dataTexture = new RedGPU.Resource.DataTexture(
            redGPUContext,
            pixels,
            state.resolution,
            state.resolution,
            {
                format: 'rgba8unorm',
                useMipmap: false,
                label: 'BasicDataTexture',
            }
        );

        // [KO] 동일한 DataTexture를 BitmapMaterial · PhongMaterial · PBRMaterial에 동시 바인딩
        // [EN] Bind the same DataTexture to BitmapMaterial, PhongMaterial, and PBRMaterial simultaneously
        const bitmapMat = new RedGPU.Material.BitmapMaterial(redGPUContext, dataTexture);
        const bitmapMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2.2, 2.2, 2.2),
            bitmapMat
        );
        bitmapMesh.setPosition(-3.4, 0.2, 0);
        scene.addChild(bitmapMesh);

        const sphereGeo = new RedGPU.Primitive.Sphere(redGPUContext, 1.35, 48, 48);

        const phongMat = new RedGPU.Material.PhongMaterial(redGPUContext);
        phongMat.diffuseTexture = dataTexture;
        phongMat.shininess = 48;
        const phongMesh = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, phongMat);
        phongMesh.setPosition(0, 0.2, 0);
        scene.addChild(phongMesh);

        const pbrMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        pbrMat.baseColorTexture = dataTexture;
        pbrMat.metallicFactor = 0.25;
        pbrMat.roughnessFactor = 0.28;
        const pbrMesh = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, pbrMat);
        pbrMesh.setPosition(3.4, 0.2, 0);
        scene.addChild(pbrMesh);

        const addLabel = (title, x) => {
            const label = new RedGPU.Display.TextField3D(
                redGPUContext,
                `<b style="color:#ffffff">${title}</b>`
            );
            label.fontFamily = 'sans-serif';
            label.fontSize = 17;
            label.background = 'transparent';
            label.usePixelSize = true;
            label.setPosition(x, -1.95, 0);
            scene.addChild(label);
        };

        addLabel('BitmapMaterial', -3.4);
        addLabel('PhongMaterial', 0);
        addLabel('PBRMaterial', 3.4);

        const applyFilter = () => {
            bitmapMat.diffuseTextureSampler.magFilter = state.filter;
            bitmapMat.diffuseTextureSampler.minFilter = state.filter;
            phongMat.diffuseTextureSampler.magFilter = state.filter;
            phongMat.diffuseTextureSampler.minFilter = state.filter;
            pbrMat.baseColorTextureSampler.magFilter = state.filter;
            pbrMat.baseColorTextureSampler.minFilter = state.filter;
        };

        // [KO] 해상도나 패턴 변경 시 새 배열을 채워 dataTexture.resize()로 반영
        // [EN] Refill buffer and apply via dataTexture.resize() when resolution or pattern changes
        const rebuild = () => {
            const size = state.resolution;
            if (pixels.byteLength !== size * size * 4) {
                pixels = new Uint8Array(size * size * 4);
            }
            fillProceduralPixels(pixels, size, state.pattern, state.cells);
            dataTexture.resize(size, size, pixels);
        };

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            if (state.rotate) {
                bitmapMesh.rotationY += dt * 24;
                phongMesh.rotationY += dt * 20;
                pbrMesh.rotationY -= dt * 20;
            }
        });

        renderTestPane(redGPUContext, state, rebuild, applyFilter);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const fillProceduralPixels = (pixels, size, pattern, cells) => {
    const inv = 1 / size;
    for (let y = 0; y < size; y++) {
        const v = y * inv;
        const row = y * size;
        for (let x = 0; x < size; x++) {
            const u = x * inv;
            const off = (row + x) * 4;
            if (pattern === 'Checker LUT') {
                const cx = Math.floor(u * cells);
                const cy = Math.floor(v * cells);
                const mul = ((cx + cy) & 1) === 0 ? 1.0 : 0.32;
                pixels[off] = (u * 255 * mul) | 0;
                pixels[off + 1] = (v * 255 * mul) | 0;
                pixels[off + 2] = ((1 - u * 0.5) * 240 * mul) | 0;
            } else if (pattern === 'Radial Gradient') {
                const d = Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 2.0);
                const invD = 1 - d;
                pixels[off] = (30 + invD * 225) | 0;
                pixels[off + 1] = (60 + invD * 170) | 0;
                pixels[off + 2] = (120 + d * 135) | 0;
            } else {
                const band = Math.floor(u * cells) / Math.max(1, cells - 1);
                pixels[off] = (band * 255) | 0;
                pixels[off + 1] = ((1 - band * 0.6) * 210) | 0;
                pixels[off + 2] = (255 - band * 180) | 0;
            }
            pixels[off + 3] = 255;
        }
    }
};

const renderTestPane = (redGPUContext, state, onRebuild, onFilterChange) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'DataTexture Basic', expanded: true});
            folder.addBinding(state, 'pattern', {
                options: {
                    'Checker LUT': 'Checker LUT',
                    'Radial Gradient': 'Radial Gradient',
                    'Stepped Ramp': 'Stepped Ramp',
                },
            }).on('change', onRebuild);
            folder.addBinding(state, 'resolution', {
                options: {
                    '16 x 16': 16,
                    '64 x 64': 64,
                    '128 x 128': 128,
                    '256 x 256': 256,
                },
            }).on('change', onRebuild);
            folder.addBinding(state, 'filter', {
                options: {
                    linear: 'linear',
                    nearest: 'nearest',
                },
            }).on('change', onFilterChange);
            folder.addBinding(state, 'cells', {min: 2, max: 16, step: 1}).on('change', onRebuild);
            folder.addBinding(state, 'rotate');
        },
    });
};
