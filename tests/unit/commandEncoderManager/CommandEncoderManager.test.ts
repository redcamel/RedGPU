import {describe, expect, it, vi} from 'vitest';
import CommandEncoderManager from '../../../src/commandEncoderManager/CommandEncoderManager';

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
});
