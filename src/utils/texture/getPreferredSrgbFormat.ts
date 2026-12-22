/**
 * [KO] 지정된 캔버스 포맷(생략 시 `navigator.gpu.getPreferredCanvasFormat()`)에 대응하는 sRGB `GPUTextureFormat`을 반환합니다.
 * [EN] Returns the sRGB `GPUTextureFormat` corresponding to the given canvas format (defaults to `navigator.gpu.getPreferredCanvasFormat()`).
 *
 * @param format -
 * [KO] 기준 텍스처 포맷 (생략 시 브라우저 기본 캔버스 포맷 사용)
 * [EN] Base texture format (defaults to browser preferred canvas format)
 * @returns
 * [KO] sRGB `GPUTextureFormat`
 * [EN] sRGB `GPUTextureFormat`
 * @category Texture
 */
const getPreferredSrgbFormat = (
    format?: GPUTextureFormat
): GPUTextureFormat => {
    const baseFormat = format ?? (navigator.gpu?.getPreferredCanvasFormat ? navigator.gpu.getPreferredCanvasFormat() : 'rgba8unorm');
    if (baseFormat.endsWith('-srgb')) return baseFormat;
    return baseFormat === 'bgra8unorm' ? 'bgra8unorm-srgb' : 'rgba8unorm-srgb';
};

export default getPreferredSrgbFormat;
