/**
 * [KO] GPUBuffer의 데이터를 읽어와 ArrayBuffer로 반환합니다.
 * [EN] Reads data from GPUBuffer and returns it as an ArrayBuffer.
 */
export async function readGPUBufferToCPU(
    device: GPUDevice,
    gpuBuffer: GPUBuffer
): Promise<ArrayBuffer | null> {
    const size = gpuBuffer.size;
    if (size === 0 || (gpuBuffer.usage & GPUBufferUsage.COPY_SRC) === 0) {
        return null;
    }

    let stagingBuffer: GPUBuffer | null = null;
    try {
        // 1. Create a staging buffer with MAP_READ and COPY_DST usage
        stagingBuffer = device.createBuffer({
            size,
            usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
        });

        // 2. Encode copy command
        const commandEncoder = device.createCommandEncoder();
        commandEncoder.copyBufferToBuffer(gpuBuffer, 0, stagingBuffer, 0, size);

        // 3. Submit and wait for completion
        device.queue.submit([commandEncoder.finish()]);

        // 4. Map the staging buffer
        await stagingBuffer.mapAsync(GPUMapMode.READ);

        // 5. Get a copy of the data
        return stagingBuffer.getMappedRange().slice(0);
    } catch (e) {
        console.error('Failed to read GPU buffer:', e);
        return null;
    } finally {
        if (stagingBuffer) {
            if (stagingBuffer.mapState === 'mapped') {
                stagingBuffer.unmap();
            }
            stagingBuffer.destroy();
        }
    }
}
