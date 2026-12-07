import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('SpriteSheet3D & SpriteSheet2D UV Mapping and Loop Initialization', () => {
    let harness: SharedWebGPUHarness;

    test.beforeEach(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(async () => {
        harness.assertNoErrors();
        await harness.dispose();
    });

    // 비정방 4x3 시트로 행 인덱스(segmentW), 위→아래 V 오프셋(+) 방향, loop=false 초기화를 SpriteSheet3D에서 검증
    test('samples 4x3 non-square sprite sheet frames top-to-bottom and preserves loop=false in SpriteSheet3D', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const device: GPUDevice = ctx.gpuDevice;

            const segW = 4;
            const segH = 3;
            const cellSize = 32;
            const palette: Array<[number, number, number]> = [
                // Row 0 (top)
                [240, 20, 20],
                [20, 240, 20],
                [20, 20, 240],
                [240, 240, 20],
                // Row 1 (middle) — '-' 부호 버그 시 Row 2와 뒤바뀜
                [20, 240, 240],
                [240, 20, 240],
                [240, 128, 20],
                [128, 20, 240],
                // Row 2 (bottom)
                [20, 128, 240],
                [128, 240, 20],
                [240, 128, 128],
                [240, 240, 240],
            ];

            const sheetCanvas = document.createElement('canvas');
            sheetCanvas.width = segW * cellSize;
            sheetCanvas.height = segH * cellSize;
            const c2d = sheetCanvas.getContext('2d')!;
            for (let row = 0; row < segH; row++) {
                for (let col = 0; col < segW; col++) {
                    const [r, g, b] = palette[row * segW + col];
                    c2d.fillStyle = `rgb(${r},${g},${b})`;
                    c2d.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
                }
            }
            const dataUrl = sheetCanvas.toDataURL('image/png');

            const readCenterPixel = async (rt: any): Promise<[number, number, number]> => {
                const tex: GPUTexture = rt.gpuTexture;
                const readBuf = device.createBuffer({
                    size: 256,
                    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
                });
                const encoder = device.createCommandEncoder();
                encoder.copyTextureToBuffer(
                    {texture: tex, origin: {x: Math.floor(tex.width / 2), y: Math.floor(tex.height / 2), z: 0}},
                    {buffer: readBuf, bytesPerRow: 256},
                    {width: 1, height: 1, depthOrArrayLayers: 1}
                );
                device.queue.submit([encoder.finish()]);
                await readBuf.mapAsync(GPUMapMode.READ);
                const mapped = new Uint8Array(readBuf.getMappedRange());
                const rgb: [number, number, number] = [mapped[0], mapped[1], mapped[2]];
                readBuf.unmap();
                readBuf.destroy();
                return rgb;
            };

            const waitForTextureLoaded = async (tex: any) => {
                for (let i = 0; i < 60; i++) {
                    if (tex.gpuTexture && tex.gpuTexture.width === segW * cellSize) return;
                    await new Promise((r) => setTimeout(r, 25));
                }
                throw new Error('SpriteSheet BitmapTexture failed to load in time');
            };

            const renderer = new RedGPU.Renderer();
            ctx.antialiasingManager.useTAA = false;

            const info3D = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl, segW, segH, 12, 0, false, 0);
            const sprite3D = new RedGPU.Display.SpriteSheet3D(ctx, info3D);
            sprite3D.worldSize = 4;
            const loop3D = sprite3D.loop;

            await waitForTextureLoaded(info3D.texture);

            const scene3D = new RedGPU.Display.Scene();
            scene3D.addChild(sprite3D);
            const cam3D = new RedGPU.Camera.PerspectiveCamera();
            cam3D.setPosition(0, 0, 3);
            cam3D.lookAt(0, 0, 0);
            const view3D = new RedGPU.Display.View3D(ctx, scene3D, cam3D);
            const rt3D = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 64,
                height: 64,
                format: 'rgba8unorm',
                useDepth: true
            });
            view3D.renderTarget = rt3D;

            const checkIndices = [0, 3, 4, 5, 8, 11];
            const samples3D: Array<{
                index: number;
                actual: [number, number, number];
                expected: [number, number, number]
            }> = [];
            renderer.renderToTarget(view3D, rt3D);
            for (const idx of checkIndices) {
                sprite3D.currentIndex = idx;
                renderer.renderToTarget(view3D, rt3D);
                renderer.renderToTarget(view3D, rt3D);
                await device.queue.onSubmittedWorkDone();
                samples3D.push({
                    index: idx,
                    actual: await readCenterPixel(rt3D),
                    expected: palette[idx],
                });
            }

            view3D.destroy();
            rt3D.destroy();
            ctx.commandEncoderManager.submitAll();

            return {loop3D, samples3D};
        });

        expect(result.loop3D).toBe(false);
        for (const s of result.samples3D) {
            const msg = `3D frame ${s.index}: actual=${JSON.stringify(s.actual)} expected=${JSON.stringify(s.expected)}`;
            expect(Math.abs(s.actual[0] - s.expected[0]), `${msg} (R)`).toBeLessThanOrEqual(25);
            expect(Math.abs(s.actual[1] - s.expected[1]), `${msg} (G)`).toBeLessThanOrEqual(25);
            expect(Math.abs(s.actual[2] - s.expected[2]), `${msg} (B)`).toBeLessThanOrEqual(25);
        }
    });

    // 비정방 4x3 시트로 행 인덱스(segmentW), 위→아래 V 오프셋(+) 방향, loop=false 초기화 및 초기 width/height 유한성 검증
    test('samples 4x3 non-square sprite sheet frames top-to-bottom and preserves loop=false in SpriteSheet2D', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const device: GPUDevice = ctx.gpuDevice;

            const segW = 4;
            const segH = 3;
            const cellSize = 32;
            const palette: Array<[number, number, number]> = [
                [240, 20, 20],
                [20, 240, 20],
                [20, 20, 240],
                [240, 240, 20],
                [20, 240, 240],
                [240, 20, 240],
                [240, 128, 20],
                [128, 20, 240],
                [20, 128, 240],
                [128, 240, 20],
                [240, 128, 128],
                [240, 240, 240],
            ];

            const sheetCanvas = document.createElement('canvas');
            sheetCanvas.width = segW * cellSize;
            sheetCanvas.height = segH * cellSize;
            const c2d = sheetCanvas.getContext('2d')!;
            for (let row = 0; row < segH; row++) {
                for (let col = 0; col < segW; col++) {
                    const [r, g, b] = palette[row * segW + col];
                    c2d.fillStyle = `rgb(${r},${g},${b})`;
                    c2d.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
                }
            }
            const dataUrl = sheetCanvas.toDataURL('image/png');

            const readCenterPixel = async (rt: any): Promise<[number, number, number]> => {
                const tex: GPUTexture = rt.gpuTexture;
                const readBuf = device.createBuffer({
                    size: 256,
                    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
                });
                const encoder = device.createCommandEncoder();
                encoder.copyTextureToBuffer(
                    {texture: tex, origin: {x: Math.floor(tex.width / 2), y: Math.floor(tex.height / 2), z: 0}},
                    {buffer: readBuf, bytesPerRow: 256},
                    {width: 1, height: 1, depthOrArrayLayers: 1}
                );
                device.queue.submit([encoder.finish()]);
                await readBuf.mapAsync(GPUMapMode.READ);
                const mapped = new Uint8Array(readBuf.getMappedRange());
                const rgb: [number, number, number] = [mapped[0], mapped[1], mapped[2]];
                readBuf.unmap();
                readBuf.destroy();
                return rgb;
            };

            const waitForTextureLoaded = async (tex: any) => {
                for (let i = 0; i < 60; i++) {
                    if (tex.gpuTexture && tex.gpuTexture.width === segW * cellSize) return;
                    await new Promise((r) => setTimeout(r, 25));
                }
                throw new Error('SpriteSheet BitmapTexture failed to load in time');
            };

            const renderer = new RedGPU.Renderer();
            ctx.antialiasingManager.useTAA = false;

            const info2D = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl + '#sprite2d', segW, segH, 12, 0, false, 0);
            const sprite2D = new RedGPU.Display.SpriteSheet2D(ctx, info2D);
            const loop2D = sprite2D.loop;
            const initialWidthIsFinite = Number.isFinite(sprite2D.width) && Number.isFinite(sprite2D.height);

            await waitForTextureLoaded(info2D.texture);

            const scene2D = new RedGPU.Display.Scene();
            const cssCenter = 32 / (window.devicePixelRatio * ctx.renderScale);
            sprite2D.setPosition(cssCenter, cssCenter);
            sprite2D.setScale(2, 2);
            scene2D.addChild(sprite2D);
            const view2D = new RedGPU.Display.View2D(ctx, scene2D);
            const rt2D = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 64,
                height: 64,
                format: 'rgba8unorm',
                useDepth: true
            });
            view2D.renderTarget = rt2D;

            const checkIndices = [0, 3, 4, 5, 8, 11];
            const samples2D: Array<{
                index: number;
                actual: [number, number, number];
                expected: [number, number, number]
            }> = [];
            renderer.renderToTarget(view2D, rt2D);
            for (const idx of checkIndices) {
                sprite2D.currentIndex = idx;
                renderer.renderToTarget(view2D, rt2D);
                renderer.renderToTarget(view2D, rt2D);
                await device.queue.onSubmittedWorkDone();
                samples2D.push({
                    index: idx,
                    actual: await readCenterPixel(rt2D),
                    expected: palette[idx],
                });
            }

            view2D.destroy();
            rt2D.destroy();
            ctx.commandEncoderManager.submitAll();

            return {loop2D, initialWidthIsFinite, samples2D};
        });

        expect(result.loop2D).toBe(false);
        expect(result.initialWidthIsFinite).toBe(true);
        for (const s of result.samples2D) {
            const msg = `2D frame ${s.index}: actual=${JSON.stringify(s.actual)} expected=${JSON.stringify(s.expected)}`;
            expect(Math.abs(s.actual[0] - s.expected[0]), `${msg} (R)`).toBeLessThanOrEqual(25);
            expect(Math.abs(s.actual[1] - s.expected[1]), `${msg} (G)`).toBeLessThanOrEqual(25);
            expect(Math.abs(s.actual[2] - s.expected[2]), `${msg} (B)`).toBeLessThanOrEqual(25);
        }
    });
});
