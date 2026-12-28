import {beforeAll, describe, expect, it, vi} from 'vitest';
import GPUTimestampProfiler from '../../../src/commandEncoderManager/GPUTimestampProfiler';
import CommandEncoderManager from '../../../src/commandEncoderManager/CommandEncoderManager';
import {COMMAND_ENCODER_TYPE} from '../../../src/commandEncoderManager/COMMAND_ENCODER_TYPE';

vi.mock('../../../src/runtimeChecker/validateFunc/validateRedGPUContext', () => ({
    default: () => true,
}));

beforeAll(() => {
    if (typeof globalThis.GPUBufferUsage === 'undefined') {
        Object.defineProperty(globalThis, 'GPUBufferUsage', {
            value: {
                MAP_READ: 0x0001,
                MAP_WRITE: 0x0002,
                COPY_SRC: 0x0004,
                COPY_DST: 0x0008,
                QUERY_RESOLVE: 0x0200,
            },
            configurable: true,
        });
    }
    if (typeof globalThis.GPUMapMode === 'undefined') {
        Object.defineProperty(globalThis, 'GPUMapMode', {
            value: {READ: 0x0001, WRITE: 0x0002},
            configurable: true,
        });
    }
});

interface MockReadbackBuffer {
    mapState: 'unmapped' | 'pending' | 'mapped';
    mapAsync: ReturnType<typeof vi.fn>;
    getMappedRange: ReturnType<typeof vi.fn>;
    unmap: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
    setTimestamps: (values: bigint[]) => void;
    resolveMap?: () => void;
    rejectMap?: (err: Error) => void;
}

const createMockDevice = (options: {
    supported: boolean;
    deferredMap?: boolean;
}) => {
    const readbackBuffers: MockReadbackBuffer[] = [];
    const querySet = {destroy: vi.fn()};
    const resolveBuffer = {destroy: vi.fn()};

    const createQuerySet = vi.fn(() => querySet);
    const createBuffer = vi.fn((desc: { usage: number }) => {
        if ((desc.usage & GPUBufferUsage.MAP_READ) !== 0) {
            let backing = new ArrayBuffer(1024);
            const buf: MockReadbackBuffer = {
                mapState: 'unmapped',
                setTimestamps: (values: bigint[]) => {
                    backing = new ArrayBuffer(Math.max(1024, values.length * 8));
                    new BigUint64Array(backing).set(values);
                },
                mapAsync: vi.fn(() => {
                    buf.mapState = 'pending';
                    if (options.deferredMap) {
                        return new Promise<void>((resolve, reject) => {
                            buf.resolveMap = () => {
                                buf.mapState = 'mapped';
                                resolve();
                            };
                            buf.rejectMap = (err: Error) => {
                                buf.mapState = 'unmapped';
                                reject(err);
                            };
                        });
                    }
                    buf.mapState = 'mapped';
                    return Promise.resolve();
                }),
                getMappedRange: vi.fn((offset = 0, size = backing.byteLength) =>
                    backing.slice(offset, offset + size)
                ),
                unmap: vi.fn(() => {
                    buf.mapState = 'unmapped';
                }),
                destroy: vi.fn(() => {
                    buf.mapState = 'unmapped';
                }),
            };
            readbackBuffers.push(buf);
            return buf;
        }
        return resolveBuffer;
    });

    const beginRenderPass = vi.fn((_desc: GPURenderPassDescriptor) => ({end: vi.fn()}));
    const beginComputePass = vi.fn(() => ({end: vi.fn()}));
    const resolveQuerySet = vi.fn();
    const copyBufferToBuffer = vi.fn();
    const finish = vi.fn(() => ({}));

    const encoder = {
        beginRenderPass,
        beginComputePass,
        resolveQuerySet,
        copyBufferToBuffer,
        finish,
    };

    const device = {
        features: new Set(options.supported ? ['timestamp-query'] : []),
        createQuerySet,
        createBuffer,
        createCommandEncoder: vi.fn(() => encoder),
        queue: {submit: vi.fn()},
    } as unknown as GPUDevice;

    const resourceManager = {
        createManagedBuffer: vi.fn((desc: GPUBufferDescriptor) => createBuffer(desc)),
    } as unknown as ConstructorParameters<typeof GPUTimestampProfiler>[1];

    return {
        device,
        resourceManager,
        encoder: encoder as unknown as GPUCommandEncoder,
        querySet,
        resolveBuffer,
        readbackBuffers,
        createQuerySet,
        createBuffer,
        resolveQuerySet,
        copyBufferToBuffer,
        beginRenderPass,
    };
};

describe('GPUTimestampProfiler (Phase 3-1)', () => {
    it('1. remains safely disabled with zero allocations when timestamp-query is unsupported', () => {
        const mock = createMockDevice({supported: false});
        const profiler = new GPUTimestampProfiler(mock.device, mock.resourceManager);

        expect(profiler.isSupported).toBe(false);
        profiler.enabled = true;
        expect(profiler.enabled).toBe(false);

        profiler.beginFrame();
        expect(profiler.allocateTimestampWrites('MainPass', COMMAND_ENCODER_TYPE.MAIN, 'render')).toBeUndefined();
        expect(profiler.canResolve()).toBe(false);
        expect(profiler.resolve(mock.encoder)).toBe(false);
        expect(mock.createQuerySet).not.toHaveBeenCalled();
        expect(mock.createBuffer).not.toHaveBeenCalled();
    });

    it('2. performs zero GPU allocations when supported but disabled by default', () => {
        const mock = createMockDevice({supported: true});
        const profiler = new GPUTimestampProfiler(mock.device, mock.resourceManager);

        expect(profiler.isSupported).toBe(true);
        expect(profiler.enabled).toBe(false);

        profiler.beginFrame();
        expect(profiler.allocateTimestampWrites('Shadow', COMMAND_ENCODER_TYPE.PRE_PROCESS, 'render')).toBeUndefined();
        expect(profiler.resolve(mock.encoder)).toBe(false);
        profiler.readback();

        expect(mock.createQuerySet).not.toHaveBeenCalled();
        expect(mock.createBuffer).not.toHaveBeenCalled();
    });

    it('3. converts BigUint64Array nanoseconds accurately and computes total/EMA with 1:1 metadata', async () => {
        const mock = createMockDevice({supported: true});
        const profiler = new GPUTimestampProfiler(mock.device, mock.resourceManager);
        profiler.enabled = true;

        profiler.beginFrame();
        const tw0 = profiler.allocateTimestampWrites('ShadowPass', COMMAND_ENCODER_TYPE.PRE_PROCESS, 'render');
        const tw1 = profiler.allocateTimestampWrites('BloomCompute', COMMAND_ENCODER_TYPE.POST_PROCESS, 'compute');

        expect(tw0).toBeDefined();
        expect(tw1).toBeDefined();
        expect(tw0!.beginningOfPassWriteIndex).toBe(0);
        expect(tw0!.endOfPassWriteIndex).toBe(1);
        expect(tw1!.beginningOfPassWriteIndex).toBe(2);
        expect(tw1!.endOfPassWriteIndex).toBe(3);

        mock.readbackBuffers[0].setTimestamps([1_000_000n, 3_500_000n, 5_000_000n, 6_250_000n]);

        expect(profiler.resolve(mock.encoder)).toBe(true);
        profiler.readback();
        await Promise.resolve();
        await Promise.resolve();

        expect(profiler.passTimings.length).toBe(2);
        expect(profiler.passTimings[0]).toEqual({
            label: 'ShadowPass',
            phase: COMMAND_ENCODER_TYPE.PRE_PROCESS,
            type: 'render',
            durationMs: 2.5,
        });
        expect(profiler.passTimings[1]).toEqual({
            label: 'BloomCompute',
            phase: COMMAND_ENCODER_TYPE.POST_PROCESS,
            type: 'compute',
            durationMs: 1.25,
        });
        expect(profiler.totalGPUTimeMs).toBeCloseTo(3.75);
        expect(profiler.emaTotalGPUTimeMs).toBeCloseTo(3.75);
        expect(mock.readbackBuffers[0].unmap).toHaveBeenCalledTimes(1);
    });

    it('4. clamps inverted timestamps to 0ms and safely handles 64-pass overflow', async () => {
        const mock = createMockDevice({supported: true});
        const profiler = new GPUTimestampProfiler(mock.device, mock.resourceManager);
        profiler.enabled = true;
        profiler.beginFrame();

        for (let i = 0; i < profiler.maxPasses; i++) {
            expect(profiler.allocateTimestampWrites(`Pass_${i}`, COMMAND_ENCODER_TYPE.MAIN, 'render')).toBeDefined();
        }
        expect(profiler.overflowed).toBe(false);
        expect(profiler.allocateTimestampWrites('OverflowPass', COMMAND_ENCODER_TYPE.MAIN, 'render')).toBeUndefined();
        expect(profiler.overflowed).toBe(true);

        // Next frame with inverted timestamps (end < start)
        profiler.beginFrame();
        profiler.allocateTimestampWrites('InvertedPass', COMMAND_ENCODER_TYPE.MAIN, 'render');
        mock.readbackBuffers[0].setTimestamps([9_000_000n, 4_000_000n]);
        profiler.resolve(mock.encoder);
        profiler.readback();
        await Promise.resolve();
        await Promise.resolve();

        expect(profiler.passTimings.length).toBe(1);
        expect(profiler.passTimings[0].durationMs).toBe(0);
        expect(profiler.totalGPUTimeMs).toBe(0);
    });

    it('5. drops readback safely when all 3 ring-buffer slots are pending', () => {
        const mock = createMockDevice({supported: true, deferredMap: true});
        const profiler = new GPUTimestampProfiler(mock.device, mock.resourceManager);
        profiler.enabled = true;

        for (let frame = 0; frame < 3; frame++) {
            profiler.beginFrame();
            profiler.allocateTimestampWrites(`Frame_${frame}`, COMMAND_ENCODER_TYPE.MAIN, 'render');
            expect(profiler.resolve(mock.encoder)).toBe(true);
            profiler.readback();
        }

        // 4th frame: all 3 slots pending
        const copyCountBefore = mock.copyBufferToBuffer.mock.calls.length;
        profiler.beginFrame();
        profiler.allocateTimestampWrites('Frame_3', COMMAND_ENCODER_TYPE.MAIN, 'render');
        expect(profiler.resolve(mock.encoder)).toBe(false);
        expect(mock.copyBufferToBuffer.mock.calls.length).toBe(copyCountBefore);
        expect(profiler.droppedReadbackCount).toBe(1);
    });

    it('6. restores cached GPURenderPassDescriptor.timestampWrites to undefined in CommandEncoderManager', () => {
        const mock = createMockDevice({supported: true});
        const fakeContext = {
            gpuDevice: mock.device,
            resourceManager: mock.resourceManager
        } as unknown as ConstructorParameters<typeof CommandEncoderManager>[0];
        const manager = new CommandEncoderManager(fakeContext);
        manager.timestampProfiler.enabled = true;
        manager.timestampProfiler.beginFrame();

        const cachedDescriptor: GPURenderPassDescriptor = {
            label: 'CachedMainPass',
            colorAttachments: [],
        };

        let seenDuringPass: GPURenderPassTimestampWrites | undefined;
        mock.beginRenderPass.mockImplementationOnce((desc: GPURenderPassDescriptor) => {
            seenDuringPass = desc.timestampWrites;
            return {end: vi.fn()};
        });

        manager.addMainRenderPass(cachedDescriptor, () => {
        });

        expect(seenDuringPass).toBeDefined();
        expect(cachedDescriptor.timestampWrites).toBeUndefined();
        manager.destroy();
    });

    it('7. releases all GPU resources on destroy() and suppresses pending mapAsync races/rejections', async () => {
        const mock = createMockDevice({supported: true, deferredMap: true});
        const profiler = new GPUTimestampProfiler(mock.device, mock.resourceManager);
        profiler.enabled = true;

        profiler.beginFrame();
        profiler.allocateTimestampWrites('RacePass', COMMAND_ENCODER_TYPE.MAIN, 'render');
        profiler.resolve(mock.encoder);
        profiler.readback();

        profiler.destroy();

        expect(profiler.enabled).toBe(false);
        expect(mock.querySet.destroy).toHaveBeenCalledTimes(1);
        expect(mock.resolveBuffer.destroy).toHaveBeenCalledTimes(1);
        for (const buf of mock.readbackBuffers) {
            expect(buf.destroy).toHaveBeenCalledTimes(1);
        }

        // Simulate AbortError rejection after destroy — must not throw unhandled rejection
        mock.readbackBuffers[0].rejectMap?.(new Error('AbortError: Device destroyed'));
        await Promise.resolve();
        await Promise.resolve();

        expect(profiler.passTimings.length).toBe(0);
        expect(profiler.totalGPUTimeMs).toBe(0);
    });
});
