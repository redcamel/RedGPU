import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('View2D Direct LDR Overlay, Hierarchy 1:1 Order & Alpha Preservation', () => {
    let harness: SharedWebGPUHarness;

    test.beforeEach(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(async () => {
        harness.assertNoErrors();
        await harness.dispose();
    });

    test('renders mixed opaque, translucent, transparent, and TextField2D strictly in hierarchy order across setChildIndex and addChildAt', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const device: GPUDevice = ctx.gpuDevice;

            const readCenterPixel = async (rt: any): Promise<[number, number, number, number]> => {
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
                const rgba: [number, number, number, number] = [mapped[0], mapped[1], mapped[2], mapped[3]];
                readBuf.unmap();
                readBuf.destroy();
                return rgba;
            };

            const renderer = new RedGPU.Renderer();
            ctx.antialiasingManager.useTAA = false;

            const scene = new RedGPU.Display.Scene();
            const view = new RedGPU.Display.View2D(ctx, scene);
            const rt = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 64,
                height: 64,
                format: 'rgba8unorm',
                useDepth: true,
            });
            view.renderTarget = rt;

            const renderAndRead = async () => {
                renderer.renderToTarget(view, rt);
                renderer.renderToTarget(view, rt);
                await device.queue.onSubmittedWorkDone();
                return await readCenterPixel(rt);
            };

            const redMat = new RedGPU.Material.ColorMaterial(ctx, '#ff0000');
            const opaqueRed = new RedGPU.Display.Sprite2D(ctx, redMat);
            opaqueRed.setSize(64, 64);
            opaqueRed.setPosition(32, 32);

            const greenMat = new RedGPU.Material.ColorMaterial(ctx, '#00ff00');
            greenMat.opacity = 0.5;
            const translucentGreen = new RedGPU.Display.Sprite2D(ctx, greenMat);
            translucentGreen.setSize(64, 64);
            translucentGreen.setPosition(32, 32);

            const blueData = new Uint8Array([0, 0, 255, 255]);
            const blueTex = new RedGPU.Resource.DataTexture(ctx, blueData, 1, 1, {
                format: 'rgba8unorm',
                useMipmap: false
            });
            const blueMat = new RedGPU.Material.BitmapMaterial(ctx, blueTex);
            blueMat.transparent = true;
            const transparentBlue = new RedGPU.Display.Sprite2D(ctx, blueMat);
            transparentBlue.setSize(64, 64);
            transparentBlue.setPosition(32, 32);

            const textField = new RedGPU.Display.TextField2D(ctx);
            textField.text = 'TEST';
            textField.fontSize = 32;
            textField.color = '#00ffff';
            textField.background = '#00ffff';
            textField.padding = 40;
            textField.setPosition(32, 32);

            scene.addChild(opaqueRed);
            scene.addChild(translucentGreen);
            scene.addChild(transparentBlue);
            const pixelBlueOnTop = await renderAndRead();

            scene.setChildIndex(opaqueRed, scene.numChildren - 1);
            const pixelRedOnTop = await renderAndRead();

            scene.setChildIndex(translucentGreen, scene.numChildren - 1);
            const pixelGreenBlendOnRed = await renderAndRead();

            scene.addChildAt(textField, 0);
            let textReady = false;
            for (let i = 0; i < 60; i++) {
                renderer.renderToTarget(view, rt);
                await new Promise((r) => requestAnimationFrame(r));
                if (
                    textField.width > 10 &&
                    textField.height > 10 &&
                    textField.material.diffuseTexture?.gpuTexture?.width > 10
                ) {
                    textReady = true;
                    break;
                }
                await new Promise((r) => setTimeout(r, 25));
            }
            if (!textReady) {
                throw new Error(`TextField2D texture not ready: w=${textField.width}, h=${textField.height}`);
            }
            const pixelTextAtBack = await renderAndRead();

            scene.setChildIndex(textField, scene.numChildren - 1);
            const pixelTextOnTop = await renderAndRead();

            rt.destroy();
            blueTex.destroy();

            return {
                pixelBlueOnTop,
                pixelRedOnTop,
                pixelGreenBlendOnRed,
                pixelTextAtBack,
                pixelTextOnTop,
            };
        });

        expect(result.pixelBlueOnTop[0]).toBeLessThan(50);
        expect(result.pixelBlueOnTop[1]).toBeLessThan(50);
        expect(result.pixelBlueOnTop[2]).toBeGreaterThan(200);

        expect(result.pixelRedOnTop[0]).toBeGreaterThan(200);
        expect(result.pixelRedOnTop[1]).toBeLessThan(50);
        expect(result.pixelRedOnTop[2]).toBeLessThan(50);

        expect(result.pixelGreenBlendOnRed[0]).toBeGreaterThan(80);
        expect(result.pixelGreenBlendOnRed[1]).toBeGreaterThan(80);
        expect(result.pixelGreenBlendOnRed[2]).toBeLessThan(50);

        expect(result.pixelTextAtBack[0]).toBeGreaterThan(80);
        expect(result.pixelTextAtBack[1]).toBeGreaterThan(80);
        expect(result.pixelTextAtBack[2]).toBeLessThan(50);

        expect(result.pixelTextOnTop[0]).toBeLessThan(60);
        expect(result.pixelTextOnTop[1]).toBeGreaterThan(200);
        expect(result.pixelTextOnTop[2]).toBeGreaterThan(200);
    });

    test('enforces default 2D depthStencilState and respects Group2D nested DFS hierarchy order', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const device: GPUDevice = ctx.gpuDevice;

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

            const sprite2D = new RedGPU.Display.Sprite2D(ctx, new RedGPU.Material.ColorMaterial(ctx, '#ff0000'));
            const textField2D = new RedGPU.Display.TextField2D(ctx);
            const line2D = new RedGPU.Display.Line2D(ctx);
            const c = document.createElement('canvas');
            c.width = 4;
            c.height = 4;
            const sheetInfo = new RedGPU.Display.SpriteSheetInfo(ctx, c.toDataURL('image/png'), 1, 1);
            const spriteSheet2D = new RedGPU.Display.SpriteSheet2D(ctx, sheetInfo);

            const defaults = {
                sprite2D: {
                    write: sprite2D.depthStencilState.depthWriteEnabled,
                    compare: sprite2D.depthStencilState.depthCompare,
                },
                spriteSheet2D: {
                    write: spriteSheet2D.depthStencilState.depthWriteEnabled,
                    compare: spriteSheet2D.depthStencilState.depthCompare,
                },
                textField2D: {
                    write: textField2D.depthStencilState.depthWriteEnabled,
                    compare: textField2D.depthStencilState.depthCompare,
                },
                line2D: {
                    write: line2D.depthStencilState.depthWriteEnabled,
                    compare: line2D.depthStencilState.depthCompare,
                },
            };

            const renderer = new RedGPU.Renderer();
            ctx.antialiasingManager.useTAA = false;
            const scene = new RedGPU.Display.Scene();
            const view = new RedGPU.Display.View2D(ctx, scene);
            const rt = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 64,
                height: 64,
                format: 'rgba8unorm',
                useDepth: true,
            });
            view.renderTarget = rt;

            const group = new RedGPU.Display.Group2D();
            const blueMat = new RedGPU.Material.ColorMaterial(ctx, '#0000ff');
            blueMat.transparent = true;
            const childBlue = new RedGPU.Display.Sprite2D(ctx, blueMat);
            childBlue.setSize(64, 64);
            childBlue.setPosition(32, 32);
            group.addChild(childBlue);

            sprite2D.setSize(64, 64);
            sprite2D.setPosition(32, 32);

            scene.addChild(group);
            scene.addChild(sprite2D);
            renderer.renderToTarget(view, rt);
            renderer.renderToTarget(view, rt);
            await device.queue.onSubmittedWorkDone();
            const pixelGroupBehind = await readCenterPixel(rt);

            scene.setChildIndex(group, scene.numChildren - 1);
            renderer.renderToTarget(view, rt);
            renderer.renderToTarget(view, rt);
            await device.queue.onSubmittedWorkDone();
            const pixelGroupFront = await readCenterPixel(rt);

            rt.destroy();

            return {defaults, pixelGroupBehind, pixelGroupFront};
        });

        for (const key of ['sprite2D', 'spriteSheet2D', 'textField2D', 'line2D'] as const) {
            expect(result.defaults[key].write).toBe(false);
            expect(result.defaults[key].compare).toBe('always');
        }

        expect(result.pixelGroupBehind[0]).toBeGreaterThan(200);
        expect(result.pixelGroupBehind[2]).toBeLessThan(50);

        expect(result.pixelGroupFront[0]).toBeLessThan(50);
        expect(result.pixelGroupFront[2]).toBeGreaterThan(200);
    });

    test('preserves full alpha (255) when a translucent Sprite2D with blendMode=NORMAL overlaps an opaque Sprite2D in offscreen View2D', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const device: GPUDevice = ctx.gpuDevice;

            const readCenterRGBA = async (rt: any): Promise<[number, number, number, number]> => {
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
                const rgba: [number, number, number, number] = [mapped[0], mapped[1], mapped[2], mapped[3]];
                readBuf.unmap();
                readBuf.destroy();
                return rgba;
            };

            const renderer = new RedGPU.Renderer();
            ctx.antialiasingManager.useTAA = false;
            ctx.backgroundColor.setColorByRGBA(0, 0, 0, 0);

            const scene = new RedGPU.Display.Scene();
            scene.useBackgroundColor = false;
            const view = new RedGPU.Display.View2D(ctx, scene);
            const rt = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 64,
                height: 64,
                format: 'rgba8unorm',
                useDepth: true,
            });
            view.renderTarget = rt;

            const opaqueMat = new RedGPU.Material.ColorMaterial(ctx, '#0066ff');
            const opaqueSprite = new RedGPU.Display.Sprite2D(ctx, opaqueMat);
            opaqueSprite.setSize(64, 64);
            opaqueSprite.setPosition(32, 32);
            opaqueSprite.blendMode = 'NORMAL';

            const translucentMat = new RedGPU.Material.ColorMaterial(ctx, '#0066ff');
            translucentMat.opacity = 0.5;
            const translucentSprite = new RedGPU.Display.Sprite2D(ctx, translucentMat);
            translucentSprite.setSize(64, 64);
            translucentSprite.setPosition(32, 32);
            translucentSprite.blendMode = 'NORMAL';

            scene.addChild(opaqueSprite);
            scene.addChild(translucentSprite);

            renderer.renderToTarget(view, rt);
            renderer.renderToTarget(view, rt);
            await device.queue.onSubmittedWorkDone();

            const overlapRGBA = await readCenterRGBA(rt);
            const alphaSrcFactor = translucentMat.blendAlphaState.srcFactor;

            rt.destroy();
            return {overlapRGBA, alphaSrcFactor};
        });

        expect(result.alphaSrcFactor).toBe('one');
        expect(result.overlapRGBA[3]).toBe(255);
    });

    test('renders View2D via FinalRender Direct LDR Overlay (-srgb) directly over View3D with accurate MULTIPLY and no alpha bleed-through', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const device: GPUDevice = ctx.gpuDevice;
            const canvas: HTMLCanvasElement = ctx.htmlCanvas;

            const readCanvasPixel = (px: number, py: number): [number, number, number, number] => {
                const probe = document.createElement('canvas');
                probe.width = canvas.width;
                probe.height = canvas.height;
                const c2d = probe.getContext('2d')!;
                c2d.drawImage(canvas, 0, 0);
                const d = c2d.getImageData(px, py, 1, 1).data;
                return [d[0], d[1], d[2], d[3]];
            };

            const renderer = new RedGPU.Renderer();
            ctx.antialiasingManager.useTAA = false;
            ctx.removeAllViews();

            // 1. View3D: 노랑(#ffff00) 배경
            const scene3D = new RedGPU.Display.Scene();
            scene3D.useBackgroundColor = true;
            scene3D.backgroundColor.setColorByHEX('#ffff00');
            const cam3D = new RedGPU.Camera.PerspectiveCamera();
            const view3D = new RedGPU.Display.View3D(ctx, scene3D, cam3D);
            ctx.addView(view3D);

            // 2. View2D (Direct LDR Overlay): 왼쪽 = MULTIPLY 빨강, 오른쪽 = 불투명 파랑 위 반투명 파랑
            const scene2D = new RedGPU.Display.Scene();
            scene2D.useBackgroundColor = false;
            const view2D = new RedGPU.Display.View2D(ctx, scene2D);
            ctx.addView(view2D);

            const w = view2D.screenRectObject.width;
            const h = view2D.screenRectObject.height;

            // 왼쪽 영역: MULTIPLY 빨강(#ff0000) -> 뒤쪽 View3D 노랑(#ffff00)과 직접 곱셈 = 빨강(#ff0000)!
            const mulMat = new RedGPU.Material.ColorMaterial(ctx, '#ff0000');
            const mulSprite = new RedGPU.Display.Sprite2D(ctx, mulMat);
            mulSprite.setSize(w * 0.4, h * 0.6);
            mulSprite.setPosition(w * 0.25, h * 0.5);
            mulSprite.blendMode = 'MULTIPLY';
            scene2D.addChild(mulSprite);

            // 오른쪽 영역: 불투명 파랑(#0000ff) + 반투명 파랑(opacity=0.5) 중첩 -> 뒤쪽 View3D 노랑이 비치면 안 됨!
            const opaqueBlueMat = new RedGPU.Material.ColorMaterial(ctx, '#0000ff');
            const opaqueBlue = new RedGPU.Display.Sprite2D(ctx, opaqueBlueMat);
            opaqueBlue.setSize(w * 0.4, h * 0.6);
            opaqueBlue.setPosition(w * 0.75, h * 0.5);
            opaqueBlue.blendMode = 'NORMAL';
            scene2D.addChild(opaqueBlue);

            const halfBlueMat = new RedGPU.Material.ColorMaterial(ctx, '#0000ff');
            halfBlueMat.opacity = 0.5;
            const halfBlue = new RedGPU.Display.Sprite2D(ctx, halfBlueMat);
            halfBlue.setSize(w * 0.4, h * 0.6);
            halfBlue.setPosition(w * 0.75, h * 0.5);
            halfBlue.blendMode = 'NORMAL';
            scene2D.addChild(halfBlue);

            // 2프레임 렌더링 (WebGPU 스왑체인 캔버스는 await 후 present/clear되므로 renderFrame 직후 동기 drawImage로 캡처)
            renderer.renderFrame(ctx, performance.now());
            renderer.renderFrame(ctx, performance.now() + 16);

            const isDirect2DOverlay = view2D.renderViewStateData.isDirect2DOverlay;
            const multiplyPixel = readCanvasPixel(Math.floor(canvas.width * 0.25), Math.floor(canvas.height * 0.5));
            const overlapPixel = readCanvasPixel(Math.floor(canvas.width * 0.75), Math.floor(canvas.height * 0.5));
            await device.queue.onSubmittedWorkDone();

            ctx.removeAllViews();
            return {isDirect2DOverlay, multiplyPixel, overlapPixel};
        });

        expect(result.isDirect2DOverlay).toBe(true);

        // 왼쪽: View3D 노랑(#ffff00) × View2D MULTIPLY 빨강(#ff0000) -> 빨강 (검정이 아님!)
        expect(result.multiplyPixel[0]).toBeGreaterThan(200);
        expect(result.multiplyPixel[1]).toBeLessThan(50);
        expect(result.multiplyPixel[2]).toBeLessThan(50);

        // 오른쪽: 불투명 파랑 위 반투명 파랑 중첩 -> 뒤쪽 View3D 노랑이 비치지 않고 순수 파랑
        expect(result.overlapPixel[0]).toBeLessThan(50);
        expect(result.overlapPixel[1]).toBeLessThan(50);
        expect(result.overlapPixel[2]).toBeGreaterThan(200);
    });
});
