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

            const info3D = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl, segW, segH, {loop: false, frameRate: 0});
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

            const info2D = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl + '#sprite2d', segW, segH, {
                loop: false,
                frameRate: 0
            });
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

    // loop=false 비루프 종료 시 state='pause' 전이, play() 호출 시 startIndex 되감기 및 재재생, 중간 pause() 재개 보존 검증 (3D/2D 공통)
    test('transitions state to pause at last frame when loop=false and rewinds on play() for both SpriteSheet3D and SpriteSheet2D', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            const c2d = canvas.getContext('2d')!;
            c2d.fillStyle = '#ffffff';
            c2d.fillRect(0, 0, 64, 64);
            const dataUrl = canvas.toDataURL('image/png');

            const scene3D = new RedGPU.Display.Scene();
            const cam3D = new RedGPU.Camera.PerspectiveCamera();
            cam3D.setPosition(0, 0, 5);
            const view3D = new RedGPU.Display.View3D(ctx, scene3D, cam3D);
            ctx.addView(view3D);

            const scene2D = new RedGPU.Display.Scene();
            const view2D = new RedGPU.Display.View2D(ctx, scene2D);
            ctx.addView(view2D);

            // segmentW=2, segmentH=2 (totalFrame=4), startIndex=1, loop=false, frameRate=100 (10ms/frame)
            const info3D = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl, 2, 2, {
                startIndex: 1,
                loop: false,
                frameRate: 100
            });
            const sprite3D = new RedGPU.Display.SpriteSheet3D(ctx, info3D);
            scene3D.addChild(sprite3D);

            const info2D = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl, 2, 2, {
                startIndex: 1,
                loop: false,
                frameRate: 100
            });
            const sprite2D = new RedGPU.Display.SpriteSheet2D(ctx, info2D);
            sprite2D.setPosition(32, 32);
            scene2D.addChild(sprite2D);

            const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
            const renderer = new RedGPU.Renderer();
            // 초기 틱으로 nextFrameTime 설정 후 80ms 대기(> 4프레임)하여 마지막 프레임 종료 유도
            renderer.renderFrame(ctx, performance.now());
            await sleep(80);
            renderer.renderFrame(ctx, performance.now());

            const finished3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            const finished2D = {index: sprite2D.currentIndex, state: sprite2D.state};

            // play() 재호출 시 startIndex(1)로 되감기 & state='play' 확인
            sprite3D.play();
            sprite2D.play();
            const rewound3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            const rewound2D = {index: sprite2D.currentIndex, state: sprite2D.state};

            // 프레임 레이트를 낮추고(5fps = 200ms/frame) 다음 틱에서 1프레임 전진하는지 확인
            sprite3D.frameRate = 5;
            sprite2D.frameRate = 5;
            renderer.renderFrame(ctx, performance.now());
            await sleep(230);
            renderer.renderFrame(ctx, performance.now());
            const restarted3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            const restarted2D = {index: sprite2D.currentIndex, state: sprite2D.state};

            // 중간 프레임(index=2)에서 pause() 후 play() 시 되감기지 않고 현재 프레임 유지 확인
            sprite3D.pause();
            const pausedIndex3D = sprite3D.currentIndex;
            sprite3D.play();
            const resumedIndex3D = sprite3D.currentIndex;

            // stop() 시 0이 아닌 startIndex(1)로 복귀 & state='stop' 확인
            sprite3D.stop();
            sprite2D.stop();
            const stopped3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            const stopped2D = {index: sprite2D.currentIndex, state: sprite2D.state};

            // loop=true 반복 시 마지막 프레임 초과 후 0이 아닌 startIndex(1)로 래핑 확인
            sprite3D.loop = true;
            sprite2D.loop = true;
            sprite3D.frameRate = 100;
            sprite2D.frameRate = 100;
            sprite3D.play();
            sprite2D.play();
            renderer.renderFrame(ctx, performance.now());
            await sleep(80);
            renderer.renderFrame(ctx, performance.now());
            const looped3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            const looped2D = {index: sprite2D.currentIndex, state: sprite2D.state};

            await ctx.gpuDevice.queue.onSubmittedWorkDone();
            ctx.removeView(view3D);
            ctx.removeView(view2D);
            view3D.destroy();
            view2D.destroy();
            scene3D.destroy();
            scene2D.destroy();
            ctx.commandEncoderManager.submitAll();

            return {
                finished3D,
                finished2D,
                rewound3D,
                rewound2D,
                restarted3D,
                restarted2D,
                pausedIndex3D,
                resumedIndex3D,
                stopped3D,
                stopped2D,
                looped3D,
                looped2D,
            };
        });

        expect(res.finished3D).toEqual({index: 3, state: 'pause'});
        expect(res.finished2D).toEqual({index: 3, state: 'pause'});
        expect(res.rewound3D).toEqual({index: 1, state: 'play'});
        expect(res.rewound2D).toEqual({index: 1, state: 'play'});
        expect(res.restarted3D).toEqual({index: 2, state: 'play'});
        expect(res.restarted2D).toEqual({index: 2, state: 'play'});
        expect(res.resumedIndex3D).toBe(res.pausedIndex3D);
        expect(res.stopped3D).toEqual({index: 1, state: 'stop'});
        expect(res.stopped2D).toEqual({index: 1, state: 'stop'});
        expect(res.looped3D.state).toBe('play');
        expect(res.looped3D.index).toBeGreaterThanOrEqual(1);
        expect(res.looped3D.index).toBeLessThanOrEqual(3);
        expect(res.looped2D.state).toBe('play');
        expect(res.looped2D.index).toBeGreaterThanOrEqual(1);
        expect(res.looped2D.index).toBeLessThanOrEqual(3);
    });

    // Phase 14: 부분 구간(from~to), 역방향 재생(from > to), 단일 프레임(from === to), stop() 복귀, totalFrame 축소 및 범위 이탈 스냅 검증
    test('supports partial clip ranges, reverse playback, single-frame clips, and runtime clamping in SpriteSheet3D and SpriteSheet2D', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            const c2d = canvas.getContext('2d')!;
            c2d.fillStyle = '#ffffff';
            c2d.fillRect(0, 0, 64, 64);
            const dataUrl = canvas.toDataURL('image/png');

            const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

            // 1) SpriteSheetInfo 기본 endIndex(segmentW * segmentH - 1) 및 범위 클램프 검증
            const defaultInfo = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl, 5, 3);
            const clampedInfo = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl, 5, 3, {startIndex: 99, endIndex: 120});
            const clipInfo = new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl, 5, 3, {
                startIndex: 4,
                endIndex: 9,
                loop: true,
                frameRate: 100
            });

            const infoCheck = {
                defaultEndIndex: defaultInfo.endIndex,
                clampedStart: clampedInfo.startIndex,
                clampedEnd: clampedInfo.endIndex,
                clipStart: clipInfo.startIndex,
                clipEnd: clipInfo.endIndex,
            };

            const scene3D = new RedGPU.Display.Scene();
            const cam3D = new RedGPU.Camera.PerspectiveCamera();
            cam3D.setPosition(0, 0, 5);
            const view3D = new RedGPU.Display.View3D(ctx, scene3D, cam3D);
            ctx.addView(view3D);

            const scene2D = new RedGPU.Display.Scene();
            const view2D = new RedGPU.Display.View2D(ctx, scene2D);
            ctx.addView(view2D);

            const sprite3D = new RedGPU.Display.SpriteSheet3D(ctx, clipInfo);
            const sprite2D = new RedGPU.Display.SpriteSheet2D(ctx, clipInfo);
            sprite2D.setPosition(32, 32);
            scene3D.addChild(sprite3D);
            scene2D.addChild(sprite2D);

            const renderer = new RedGPU.Renderer();

            // 2) 부분 구간 정방향 루프 (4..9, loop=true) — 여러 틱 후에도 항상 [4, 9] 내 유지
            renderer.renderFrame(ctx, performance.now());
            await sleep(95);
            renderer.renderFrame(ctx, performance.now());
            const partialLoopInRange =
                sprite3D.currentIndex >= 4 && sprite3D.currentIndex <= 9 && sprite3D.state === 'play' &&
                sprite2D.currentIndex >= 4 && sprite2D.currentIndex <= 9 && sprite2D.state === 'play';

            // 3) 부분 구간 정방향 비루프 (4..9, loop=false) -> 9에서 pause, play()로 4 되감기
            sprite3D.play(4, 9, false, 120);
            sprite2D.play(4, 9, false, 120);
            renderer.renderFrame(ctx, performance.now());
            await sleep(100);
            renderer.renderFrame(ctx, performance.now());
            const partialEnd3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            const partialEnd2D = {index: sprite2D.currentIndex, state: sprite2D.state};
            sprite3D.play();
            sprite2D.play();
            const partialRewind3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            const partialRewind2D = {index: sprite2D.currentIndex, state: sprite2D.state};

            // 4) 역방향 루프 (14..7, loop=true) — [7, 14] 내 유지
            sprite3D.play(14, 7, true, 120);
            sprite2D.play(14, 7, true, 120);
            renderer.renderFrame(ctx, performance.now());
            await sleep(95);
            renderer.renderFrame(ctx, performance.now());
            const reverseLoopInRange =
                sprite3D.currentIndex >= 7 && sprite3D.currentIndex <= 14 && sprite3D.state === 'play' &&
                sprite2D.currentIndex >= 7 && sprite2D.currentIndex <= 14 && sprite2D.state === 'play';

            // 5) 역방향 비루프 (14..7, loop=false) -> 7에서 pause, play()로 14 되감기, stop()도 14 복귀
            sprite3D.play(14, 7, false, 120);
            sprite2D.play(14, 7, false, 120);
            renderer.renderFrame(ctx, performance.now());
            await sleep(120);
            renderer.renderFrame(ctx, performance.now());
            const reverseEnd3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            const reverseEnd2D = {index: sprite2D.currentIndex, state: sprite2D.state};
            sprite3D.play();
            sprite2D.play();
            const reverseRewind3D = {index: sprite3D.currentIndex, state: sprite3D.state};
            sprite3D.stop();
            const reverseStop3D = {index: sprite3D.currentIndex, state: sprite3D.state};

            // 6) 단일 프레임 고정 (5..5, loop=false) -> 5 유지 & state='pause'
            sprite3D.play(5, 5, false, 120);
            renderer.renderFrame(ctx, performance.now());
            await sleep(30);
            renderer.renderFrame(ctx, performance.now());
            const singleFrame3D = {index: sprite3D.currentIndex, state: sprite3D.state};

            // 7) 엣지 보완: 범위 이탈 currentIndex 스냅 + 런타임 segmentW/segmentH 축소 시 totalFrame(8) 클램프
            sprite3D.play(4, 9, false, 120);
            sprite3D.currentIndex = 0; // 클립 [4, 9] 밖으로 수동 설정
            sprite3D.segmentW = 4;     // 4x2 = totalFrame 8 -> maxIndex = 7 -> endIndex(9)가 7로 클램프되어야 함
            sprite3D.segmentH = 2;
            renderer.renderFrame(ctx, performance.now());
            await sleep(100);
            renderer.renderFrame(ctx, performance.now());
            const clampedEnd3D = {index: sprite3D.currentIndex, state: sprite3D.state};

            // 8) 런타임 방어 가드: 비객체 options(구버전 위치 인자 오용) 차단 및 segmentW=0 클램프(min: 1) 검증
            let legacyOptionsThrew = false;
            try {
                new RedGPU.Display.SpriteSheetInfo(ctx, dataUrl, 5, 3, 15 as any);
            } catch {
                legacyOptionsThrew = true;
            }
            sprite3D.segmentW = 0;
            const clampedSegmentW = sprite3D.segmentW;

            await ctx.gpuDevice.queue.onSubmittedWorkDone();
            ctx.removeView(view3D);
            ctx.removeView(view2D);
            view3D.destroy();
            view2D.destroy();
            scene3D.destroy();
            scene2D.destroy();
            ctx.commandEncoderManager.submitAll();

            return {
                infoCheck,
                partialLoopInRange,
                partialEnd3D,
                partialEnd2D,
                partialRewind3D,
                partialRewind2D,
                reverseLoopInRange,
                reverseEnd3D,
                reverseEnd2D,
                reverseRewind3D,
                reverseStop3D,
                singleFrame3D,
                clampedEnd3D,
                legacyOptionsThrew,
                clampedSegmentW,
            };
        });

        expect(res.infoCheck).toEqual({
            defaultEndIndex: 14,
            clampedStart: 14,
            clampedEnd: 14,
            clipStart: 4,
            clipEnd: 9,
        });
        expect(res.partialLoopInRange).toBe(true);
        expect(res.partialEnd3D).toEqual({index: 9, state: 'pause'});
        expect(res.partialEnd2D).toEqual({index: 9, state: 'pause'});
        expect(res.partialRewind3D).toEqual({index: 4, state: 'play'});
        expect(res.partialRewind2D).toEqual({index: 4, state: 'play'});
        expect(res.reverseLoopInRange).toBe(true);
        expect(res.reverseEnd3D).toEqual({index: 7, state: 'pause'});
        expect(res.reverseEnd2D).toEqual({index: 7, state: 'pause'});
        expect(res.reverseRewind3D).toEqual({index: 14, state: 'play'});
        expect(res.reverseStop3D).toEqual({index: 14, state: 'stop'});
        expect(res.singleFrame3D).toEqual({index: 5, state: 'pause'});
        expect(res.clampedEnd3D).toEqual({index: 7, state: 'pause'});
        expect(res.legacyOptionsThrew).toBe(true);
        expect(res.clampedSegmentW).toBe(1);
    });
});
