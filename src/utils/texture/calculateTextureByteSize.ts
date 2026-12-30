/**
 * [KO] `GPUTexture`의 포맷, 해상도, 레이어 수, 샘플 수를 기반으로 총 바이트 크기를 계산합니다.
 * [EN] Calculates the total byte size of a `GPUTexture` based on its format, resolution, layer count, and sample count.
 *
 * @param texture -
 * [KO] 바이트 크기를 계산할 대상 `GPUTexture` 객체
 * [EN] Target `GPUTexture` object to calculate byte size
 * @returns
 * [KO] 계산된 텍스처의 총 바이트 크기
 * [EN] Calculated total byte size of the texture
 * @throws
 * [KO] 지원하지 않거나 인식할 수 없는 텍스처 포맷인 경우 `Error`가 발생합니다.
 * [EN] Throws `Error` if the texture format is unsupported or unrecognized.
 * @category Texture
 */
function calculateTextureByteSize(texture: GPUTexture): number {
    const bytesPerTexel = getTextureFormatByteSize(texture.format);
    const texelCount = texture.width * texture.height * (texture.depthOrArrayLayers || 1);
    const sampleCount = texture.sampleCount || 1;
    return bytesPerTexel * texelCount * sampleCount;
}

/**
 * [KO] `GPUTextureFormat`에 해당하는 텍셀당 바이트 크기를 반환합니다.
 * [EN] Returns the byte size per texel for a given `GPUTextureFormat`.
 *
 * @param format -
 * [KO] 조회할 `GPUTextureFormat`
 * [EN] Target `GPUTextureFormat` to inspect
 * @returns
 * [KO] 텍셀당 바이트 크기 (압축 포맷은 블록 비율 기준 `0.5` 또는 `1`)
 * [EN] Byte size per texel (`0.5` or `1` for block-compressed formats)
 * @throws
 * [KO] 인식할 수 없는 텍스처 포맷인 경우 `Error`가 발생합니다.
 * [EN] Throws `Error` if the texture format is unrecognized.
 * @category Texture
 */
function getTextureFormatByteSize(format: GPUTextureFormat): number {
    switch (format) {
        case 'r8unorm':
        case 'r8snorm':
        case 'r8uint':
        case 'r8sint':
            return 1;
        case 'r16uint':
        case 'r16sint':
        case 'r16float':
        case 'r16unorm':
        case 'r16snorm':
        case 'rg8unorm':
        case 'rg8snorm':
        case 'rg8uint':
        case 'rg8sint':
            return 2;
        case 'r32uint':
        case 'r32sint':
        case 'r32float':
        case 'rg16uint':
        case 'rg16sint':
        case 'rg16float':
        case 'rg16unorm':
        case 'rg16snorm':
        case 'rgba8unorm':
        case 'rgba8unorm-srgb':
        case 'rgba8snorm':
        case 'rgba8uint':
        case 'rgba8sint':
        case 'bgra8unorm':
        case 'bgra8unorm-srgb':
        case 'rgb9e5ufloat':
        case 'rg11b10ufloat':
            return 4;
        case 'rg32uint':
        case 'rg32sint':
        case 'rg32float':
        case 'rgba16uint':
        case 'rgba16sint':
        case 'rgba16float':
        case 'rgba16unorm':
        case 'rgba16snorm':
            return 8;
        case 'rgba32uint':
        case 'rgba32sint':
        case 'rgba32float':
            return 16;
        case 'depth16unorm':
            return 2;
        case 'depth24plus':
        case 'depth32float':
            return 4;
        default:
            if (format.startsWith('bc1') || format.startsWith('bc4') || format.startsWith('etc2-rgb8')) {
                return 0.5;
            }
            if (format.startsWith('bc') || format.startsWith('etc') || format.startsWith('astc')) {
                return 1;
            }
            throw new Error(`Unrecognized texture format: ${format}`);
    }
}

export {getTextureFormatByteSize};
export default calculateTextureByteSize
