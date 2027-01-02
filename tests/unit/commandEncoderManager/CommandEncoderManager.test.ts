import {describe, expect, it, vi} from 'vitest';
import CommandEncoderManager from '../../../src/commandEncoderManager/CommandEncoderManager';
import {COMMAND_ENCODER_TYPE} from '../../../src/commandEncoderManager/COMMAND_ENCODER_TYPE';

describe('CommandEncoderManager', () => {
    // submitImmediateSync가 onSubmittedWorkDone 비동기 대기 없이 동기적으로 인코더를 기록·종료·즉시 제출하는지 검증
    it('records and submits commands synchronously via submitImmediateSync without awaiting work done', () => {
        const commandBuffer = {label: 'mockCommandBuffer'};
        const encoder = {
            copyBufferToBuffer: vi.fn(),
            finish: vi.fn(() => commandBuffer),
        };
        const createCommandEncoder = vi.fn(() => encoder);
        const submit = vi.fn();
        const onSubmittedWorkDone = vi.fn(async () => {
        });

        const mockContext: any = {
            isRedGPUContext: true,
            gpuDevice: {
                createCommandEncoder,
                queue: {
                    submit,
                    onSubmittedWorkDone,
                },
            },
        };

        const manager = new CommandEncoderManager(mockContext);
        const recordOrder: string[] = [];

        manager.submitImmediateSync('SyncCopyLabel', (enc) => {
            expect(enc).toBe(encoder);
            recordOrder.push('executed');
        });
        recordOrder.push('after_return');

        // 동기 실행 순서 및 즉시 큐 제출 확인
        expect(createCommandEncoder).toHaveBeenCalledWith({label: 'SyncCopyLabel'});
        expect(encoder.finish).toHaveBeenCalledTimes(1);
        expect(submit).toHaveBeenCalledTimes(1);
        expect(submit).toHaveBeenCalledWith([commandBuffer]);
        expect(onSubmittedWorkDone).not.toHaveBeenCalled();
        expect(recordOrder).toEqual(['executed', 'after_return']);
    });

    it('tracks Encoder Commands count and labels via useEncoder() symmetrically with pass stats', () => {
        const commandBuffer = {label: 'mockCommandBuffer'};
        const encoder = {
            finish: vi.fn(() => commandBuffer),
        };
        const mockContext: any = {
            isRedGPUContext: true,
            gpuDevice: {
                createCommandEncoder: vi.fn(() => encoder),
                queue: {
                    submit: vi.fn(),
                },
            },
        };

        const manager = new CommandEncoderManager(mockContext);
        manager.useEncoder(COMMAND_ENCODER_TYPE.RESOURCE, () => {
        }, 'SkyLight CubeMap Copy');
        manager.useEncoder(COMMAND_ENCODER_TYPE.RESOURCE, () => {
        });

        const stats = manager.submitAll();
        expect(stats?.phases.RESOURCE['Encoder Commands']).toEqual({
            count: 2,
            list: ['SkyLight CubeMap Copy', 'unlabeled']
        });
    });

    it('flushes chained addDeferredDestroy() calls enqueued while processing deferred destroys', () => {
        const mockContext: any = {
            isRedGPUContext: true,
            gpuDevice: {
                createCommandEncoder: vi.fn(),
                queue: {submit: vi.fn()},
            },
        };

        const manager = new CommandEncoderManager(mockContext);
        const destroyOrder: string[] = [];

        const rawGpuTexture = {
            destroy: vi.fn(() => {
                destroyOrder.push('rawGpuTexture');
            }),
        };
        const wrapperTexture = {
            destroy: vi.fn(() => {
                destroyOrder.push('wrapperTexture');
                manager.addDeferredDestroy(rawGpuTexture);
            }),
        };

        manager.addDeferredDestroy(wrapperTexture);
        manager.resetAll();

        expect(wrapperTexture.destroy).toHaveBeenCalledTimes(1);
        expect(rawGpuTexture.destroy).toHaveBeenCalledTimes(1);
        expect(destroyOrder).toEqual(['wrapperTexture', 'rawGpuTexture']);

        // 두 번째 resetAll() 시 중복 호출되지 않아야 함
        manager.resetAll();
        expect(wrapperTexture.destroy).toHaveBeenCalledTimes(1);
        expect(rawGpuTexture.destroy).toHaveBeenCalledTimes(1);
    });
});
