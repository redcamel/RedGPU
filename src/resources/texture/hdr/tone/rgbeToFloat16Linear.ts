import RedGPUContext from "../../../../context/RedGPUContext";
import computeShaderCode from "./rgbeToFloat16Linear.wgsl";

const COPY_BYTES_PER_ROW_ALIGNMENT = 256;
const BYTES_PER_RGBA16F_PIXEL = 8;

const pipelineCache = new WeakMap<GPUDevice, GPUComputePipeline>();
const g_constantsU32 = new Uint32Array(4);

/**
 * [KO] RGBE ➔ Float16 변환 옵션 인터페이스입니다.
 * [EN] Options interface for RGBE-to-Float16 conversion.
 * @category IBL
 */
export interface RGBEFloat16ConversionOptions {
    /**
     * [KO] 이미지 너비
     * [EN] Image width
     */
    width: number;
    /**
     * [KO] 이미지 높이
     * [EN] Image height
     */
    height: number;
    /**
     * [KO] 결과가 복사될 대상 텍스처 (`rgba16float`)
     * [EN] Target texture (`rgba16float`) to copy the result into
     */
    targetTexture: GPUTexture;
}

/**
 * [KO] RGBE ➔ Float16 변환 결과 인터페이스입니다.
 * [EN] Result interface for RGBE-to-Float16 conversion.
 * @category IBL
 */
export interface RGBEFloat16ConversionResult {
    /**
     * [KO] 처리된 총 픽셀 수
     * [EN] Total number of processed pixels
     */
    processedPixels: number;
    /**
     * [KO] 실행 시간 (ms)
     * [EN] Execution time in milliseconds
     */
    executionTime: number;
}

interface RGBEConversionBuffers {
    inputBuffer: GPUBuffer;
    outputBuffer: GPUBuffer;
    constantsBuffer: GPUBuffer;
    bytesPerRow: number;
}

/**
 * [KO] RLE가 해제된 원시 RGBE(`Uint8Array`, 픽셀당 4바이트) 데이터를 GPU 컴퓨트 셰이더에서 직접 `rgba16float` 텍스처로 변환·업로드합니다.
 * [EN] Converts RLE-decompressed raw RGBE (`Uint8Array`, 4 bytes/pixel) data directly into an `rgba16float` texture via a GPU compute shader.
 *
 * @param redGPUContext -
 * [KO] `RedGPUContext` 인스턴스
 * [EN] `RedGPUContext` instance
 * @param rgbeData -
 * [KO] RLE가 해제된 원시 RGBE 바이트 배열(`Uint8Array`)
 * [EN] RLE-decompressed raw RGBE byte array (`Uint8Array`)
 * @param options -
 * [KO] 변환 대상 해상도 및 출력 텍스처 옵션(`RGBEFloat16ConversionOptions`)
 * [EN] Target dimensions and output texture options (`RGBEFloat16ConversionOptions`)
 * @returns
 * [KO] 변환 처리 픽셀 수와 실행 시간을 담은 `Promise<RGBEFloat16ConversionResult>`
 * [EN] `Promise<RGBEFloat16ConversionResult>` containing processed pixel count and execution time
 * @category IBL
 */
export async function rgbeToFloat16Linear(
    redGPUContext: RedGPUContext,
    rgbeData: Uint8Array,
    options: RGBEFloat16ConversionOptions
): Promise<RGBEFloat16ConversionResult> {
    const startTime = performance.now();
    const {gpuDevice} = redGPUContext;
    const {width, height, targetTexture} = options;
    const pixelCount = width * height;

    let buffers: RGBEConversionBuffers | null = null;
    try {
        const computePipeline = getOrCreatePipeline(gpuDevice);
        buffers = createBuffers(redGPUContext, rgbeData, width, height);

        const rowStrideU32 = buffers.bytesPerRow >>> 2;
        g_constantsU32[0] = width;
        g_constantsU32[1] = height;
        g_constantsU32[2] = rowStrideU32;
        g_constantsU32[3] = 0;
        gpuDevice.queue.writeBuffer(buffers.constantsBuffer, 0, g_constantsU32);

        const bindGroup = gpuDevice.createBindGroup({
            layout: computePipeline.getBindGroupLayout(0),
            entries: [
                {binding: 0, resource: {buffer: buffers.inputBuffer}},
                {binding: 1, resource: {buffer: buffers.outputBuffer}},
                {binding: 2, resource: {buffer: buffers.constantsBuffer}},
            ],
            label: 'rgbe_to_float16_bindgroup',
        });

        await executeCompute(
            redGPUContext,
            computePipeline,
            bindGroup,
            buffers.outputBuffer,
            targetTexture,
            width,
            height,
            buffers.bytesPerRow
        );

        return {
            processedPixels: pixelCount,
            executionTime: performance.now() - startTime,
        };
    } catch (error) {
        console.error('RGBE Float16 변환 실패:', error);
        throw error;
    } finally {
        if (buffers) {
            buffers.inputBuffer.destroy();
            buffers.outputBuffer.destroy();
            buffers.constantsBuffer.destroy();
        }
    }
}

function getOrCreatePipeline(gpuDevice: GPUDevice): GPUComputePipeline {
    const cached = pipelineCache.get(gpuDevice);
    if (cached) return cached;

    const computeShader = gpuDevice.createShaderModule({
        code: computeShaderCode,
        label: 'rgbe_to_float16_linear_shader',
    });
    const pipeline = gpuDevice.createComputePipeline({
        layout: 'auto',
        compute: {module: computeShader, entryPoint: 'main'},
        label: 'rgbe_to_float16_linear_pipeline',
    });
    pipelineCache.set(gpuDevice, pipeline);
    return pipeline;
}

function createBuffers(
    redGPUContext: RedGPUContext,
    rgbeData: Uint8Array,
    width: number,
    height: number
): RGBEConversionBuffers {
    const {gpuDevice, resourceManager} = redGPUContext;
    const rawRowBytes = width * BYTES_PER_RGBA16F_PIXEL;
    const bytesPerRow = Math.ceil(rawRowBytes / COPY_BYTES_PER_ROW_ALIGNMENT) * COPY_BYTES_PER_ROW_ALIGNMENT;

    const inputBuffer = resourceManager.createManagedBuffer({
        size: rgbeData.byteLength,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        label: 'rgbe_float16_input_buffer',
    });

    const outputBuffer = resourceManager.createManagedBuffer({
        size: bytesPerRow * height,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
        label: 'rgbe_float16_output_buffer',
    });

    const constantsBuffer = resourceManager.createManagedBuffer({
        size: 16,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        label: 'rgbe_float16_constants_buffer',
    });

    gpuDevice.queue.writeBuffer(inputBuffer, 0, rgbeData as BufferSource);

    return {inputBuffer, outputBuffer, constantsBuffer, bytesPerRow};
}

async function executeCompute(
    redGPUContext: RedGPUContext,
    computePipeline: GPUComputePipeline,
    bindGroup: GPUBindGroup,
    outputBuffer: GPUBuffer,
    targetTexture: GPUTexture,
    width: number,
    height: number,
    bytesPerRow: number
): Promise<void> {
    const workgroupsX = Math.ceil(width / 16);
    const workgroupsY = Math.ceil(height / 16);
    if (workgroupsX > 65535 || workgroupsY > 65535) {
        throw new Error(`이미지 크기 초과: ${workgroupsX} × ${workgroupsY}`);
    }

    await redGPUContext.commandEncoderManager.immediateComputePass(
        'rgbe_to_float16_command_encoder',
        (computePass: GPUComputePassEncoder) => {
            computePass.setPipeline(computePipeline);
            computePass.setBindGroup(0, bindGroup);
            computePass.dispatchWorkgroups(workgroupsX, workgroupsY);
        },
        (commandEncoder: GPUCommandEncoder) => {
            commandEncoder.copyBufferToTexture(
                {
                    buffer: outputBuffer,
                    bytesPerRow,
                    rowsPerImage: height,
                },
                {
                    texture: targetTexture,
                },
                {
                    width,
                    height,
                    depthOrArrayLayers: 1,
                }
            );
        }
    );
}
