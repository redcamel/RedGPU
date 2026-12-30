import {throwIfAborted} from "../../../utils/abort/abortUtils";

const EXP_LUT = new Float32Array(256);
EXP_LUT[0] = 0;
for (let e = 1; e < 256; e++) {
    EXP_LUT[e] = Math.pow(2, e - 128 - 8);
}

/**
 * [KO] HDR 텍스처 데이터를 나타내는 인터페이스입니다.
 * [EN] Interface representing HDR texture data.
 * @category IBL
 */
export interface HDRData {
    /**
     * [KO] 부동 소수점 픽셀 데이터 (RGBA 순서)
     * [EN] Floating-point pixel data (RGBA order)
     */
    data: Float32Array;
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
}

/**
 * [KO] RLE 압축만 해제된 원시 RGBE 픽셀 데이터를 나타내는 인터페이스입니다.
 * [EN] Interface representing raw RGBE pixel data after RLE decompression.
 * @category IBL
 */
export interface HDRRawRGBEData {
    /**
     * [KO] 원시 RGBE 바이트 데이터 (픽셀당 4바이트: R, G, B, E)
     * [EN] Raw RGBE byte data (4 bytes per pixel: R, G, B, E)
     */
    data: Uint8Array;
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
}

/**
 * [KO] 파일 유효성 검사 결과를 나타내는 인터페이스입니다.
 * [EN] Interface representing file validation results.
 */
interface FileValidation {
    /**
     * [KO] 유효 여부
     * [EN] Whether the file is valid
     */
    isValid: boolean;
    /**
     * [KO] 파일 포맷 정보
     * [EN] File format information
     */
    format: string;
    /**
     * [KO] 에러 메시지 (선택적)
     * [EN] Error message (optional)
     */
    error?: string;
}

/**
 * [KO] Radiance HDR(.hdr) 파일을 파싱하고 로드하는 클래스입니다.
 * [EN] Class that parses and loads Radiance HDR (.hdr) files.
 *
 * [KO] RGBE 포맷의 HDR 데이터를 읽어 들여 CPU 메모리에 Float32Array 형태로 변환합니다.
 * [EN] Reads HDR data in RGBE format and converts it into a Float32Array in CPU memory.
 *
 * ### Example
 * ```typescript
 * const loader = new HDRLoader();
 * const hdrData = await loader.loadHDRFile('path/to/environment.hdr');
 * ```
 * @category IBL
 */
class HDRLoader {
    #enableDebugLogs: boolean = true;

    /**
     * [KO] HDRLoader 인스턴스를 생성합니다.
     * [EN] Creates an HDRLoader instance.
     * @param enableDebugLogs -
     * [KO] 디버그 로그 활성화 여부 (기본값: true)
     * [EN] Whether to enable debug logs (default: true)
     */
    constructor(enableDebugLogs: boolean = true) {
        this.#enableDebugLogs = enableDebugLogs;
    }

    /**
     * [KO] 디버그 로그 활성화 여부를 반환하거나 설정합니다.
     * [EN] Gets or sets whether debug logs are enabled.
     */
    get enableDebugLogs(): boolean {
        return this.#enableDebugLogs;
    }

    set enableDebugLogs(value: boolean) {
        this.#enableDebugLogs = value;
    }

    /**
     * [KO] HDR 파일을 로드하고 데이터를 반환합니다.
     * [EN] Loads an HDR file and returns the data.
     *
     * ### Example
     * ```typescript
     * const hdrData = await loader.loadHDRFile('assets/sky.hdr');
     * ```
     *
     * @param src -
     * [KO] HDR 파일 경로
     * [EN] HDR file path
     * @param signal -
     * [KO] 비동기 요청 취소를 위한 `AbortSignal` (선택)
     * [EN] Optional `AbortSignal` to cancel the asynchronous request
     * @returns
     * [KO] 파싱된 HDR 데이터(픽셀, 크기 정보 포함)를 담은 `Promise<HDRData>`
     * [EN] `Promise<HDRData>` containing parsed HDR data (including pixel and size information)
     * @throws
     * [KO] HTTP 로드 실패 또는 잘못된 포맷일 경우 Error 발생
     * [EN] Throws Error on HTTP failure or invalid format
     */
    async loadHDRFile(src: string, signal?: AbortSignal): Promise<HDRData> {
        const raw = await this.loadHDRRawRGBE(src, signal);
        const {data: rgbeData, width, height} = raw;
        const pixelCount = width * height;
        const pixelData = new Float32Array(pixelCount * 4);
        for (let i = 0, len = pixelCount * 4; i < len; i += 4) {
            const e = rgbeData[i + 3];
            if (e === 0) {
                pixelData[i] = 0;
                pixelData[i + 1] = 0;
                pixelData[i + 2] = 0;
                pixelData[i + 3] = 1;
            } else {
                const f = EXP_LUT[e];
                pixelData[i] = rgbeData[i] * f;
                pixelData[i + 1] = rgbeData[i + 1] * f;
                pixelData[i + 2] = rgbeData[i + 2] * f;
                pixelData[i + 3] = 1;
            }
        }
        return {
            data: pixelData,
            width,
            height,
        };
    }

    /**
     * [KO] HDR 파일을 로드하고 RLE만 해제된 원시 RGBE(`Uint8Array`) 데이터를 반환합니다. (GPU 직결 업로드용 고속 경로)
     * [EN] Loads an HDR file and returns RLE-decompressed raw RGBE (`Uint8Array`) data for direct GPU upload.
     *
     * @param src -
     * [KO] HDR 파일 경로
     * [EN] HDR file path
     * @param signal -
     * [KO] 비동기 요청 취소를 위한 `AbortSignal` (선택)
     * [EN] Optional `AbortSignal` to cancel the asynchronous request
     * @returns
     * [KO] RLE 해제된 원시 RGBE 데이터(`Promise<HDRRawRGBEData>`)
     * [EN] RLE-decompressed raw RGBE data (`Promise<HDRRawRGBEData>`)
     */
    async loadHDRRawRGBE(src: string, signal?: AbortSignal): Promise<HDRRawRGBEData> {
        throwIfAborted(signal);
        const response = await fetch(src, {signal});
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const buffer = await response.arrayBuffer();
        throwIfAborted(signal);
        const uint8Array = new Uint8Array(buffer);
        return this.#parseHDRRawRGBE(uint8Array, src);
    }

    #parseHDRRawRGBE(uint8Array: Uint8Array, src: string): HDRRawRGBEData {
        const validation = this.#validateHDRFile(uint8Array);
        if (!validation.isValid) {
            throw new Error(validation.error || '지원되지 않는 파일 형식입니다');
        }
        const cleanSrc = src.split('?')[0].split('#')[0].toLowerCase();
        if (cleanSrc.endsWith('.hdr')) {
            return this.#parseRGBERaw(uint8Array);
        } else if (cleanSrc.endsWith('.exr')) {
            throw new Error('EXR format not supported yet');
        } else {
            throw new Error(`Unsupported HDR format: ${src}`);
        }
    }

    #parseRGBERaw(uint8Array: Uint8Array): HDRRawRGBEData {
        let offset = 0;
        let line = '';
        const header: Record<string, string> = {};
        while (offset < uint8Array.length) {
            const char = String.fromCharCode(uint8Array[offset++]);
            if (char === '\n') break;
            line += char;
        }
        if (!line.startsWith('#?RADIANCE') && !line.startsWith('#?RGBE')) {
            throw new Error('Invalid HDR file header');
        }
        while (offset < uint8Array.length) {
            line = '';
            while (offset < uint8Array.length) {
                const char = String.fromCharCode(uint8Array[offset++]);
                if (char === '\n') break;
                line += char;
            }
            if (line.trim() === '') break;
            const equalIndex = line.indexOf('=');
            if (equalIndex > 0) {
                const key = line.substring(0, equalIndex).trim();
                header[key] = line.substring(equalIndex + 1).trim();
            }
        }
        line = '';
        while (offset < uint8Array.length) {
            const char = String.fromCharCode(uint8Array[offset++]);
            if (char === '\n') break;
            line += char;
        }
        const resolutionMatch = line.match(/-Y\s+(\d+)\s+\+X\s+(\d+)/);
        if (!resolutionMatch) {
            throw new Error('Invalid resolution format in HDR file');
        }
        const height = parseInt(resolutionMatch[1], 10);
        const width = parseInt(resolutionMatch[2], 10);
        const rgbeData = new Uint8Array(width * height * 4);
        const rowStride = width * 4;
        for (let y = 0; y < height; y++) {
            offset = this.#readRGBEScanlineInto(uint8Array, offset, width, rgbeData, y * rowStride);
        }
        return {
            data: rgbeData,
            width,
            height,
        };
    }

    #validateHDRFile(data: Uint8Array): FileValidation {
        if (data.length < 50) {
            return {
                isValid: false,
                format: 'unknown',
                error: '파일이 너무 작습니다'
            };
        }
        const header = new TextDecoder('ascii', {fatal: false})
            .decode(data.subarray(0, 50));
        if (header.startsWith('#?RADIANCE') || header.startsWith('#?RGBE')) {
            return {isValid: true, format: 'RGBE/Radiance'};
        }
        if (header.includes('RADIANCE') || header.includes('RGBE')) {
            return {isValid: true, format: 'RGBE/Radiance (variant)'};
        }
        return {
            isValid: false,
            format: 'unknown',
            error: '지원되지 않는 HDR 형식입니다'
        };
    }

    #readRGBEScanlineInto(
        data: Uint8Array,
        offset: number,
        width: number,
        outData: Uint8Array,
        outOffset: number
    ): number {
        const dataLen = data.length;
        const rowEnd = outOffset + width * 4;
        if (
            offset + 4 <= dataLen &&
            data[offset] === 0x02 &&
            data[offset + 1] === 0x02 &&
            data[offset + 2] === ((width >> 8) & 0xff) &&
            data[offset + 3] === (width & 0xff)
        ) {
            offset += 4;
            for (let channel = 0; channel < 4; channel++) {
                let pixelIndex = outOffset + channel;
                while (pixelIndex < rowEnd) {
                    if (offset >= dataLen) {
                        throw new Error('Invalid RGBE RLE scanline data: unexpected end of buffer');
                    }
                    const code = data[offset++];
                    if (code === 0) {
                        throw new Error('Invalid RGBE RLE scanline data: zero run length');
                    }
                    if (code > 128) {
                        const count = code - 128;
                        if (offset >= dataLen) {
                            throw new Error('Invalid RGBE RLE scanline data: unexpected end of buffer');
                        }
                        const value = data[offset++];
                        for (let i = 0; i < count && pixelIndex < rowEnd; i++) {
                            outData[pixelIndex] = value;
                            pixelIndex += 4;
                        }
                    } else {
                        const count = code;
                        if (offset + count > dataLen) {
                            throw new Error('Invalid RGBE RLE scanline data: unexpected end of buffer');
                        }
                        for (let i = 0; i < count && pixelIndex < rowEnd; i++) {
                            outData[pixelIndex] = data[offset++];
                            pixelIndex += 4;
                        }
                    }
                }
            }
        } else {
            const byteCount = width * 4;
            if (offset + byteCount > dataLen) {
                throw new Error('Invalid RGBE scanline data: unexpected end of buffer');
            }
            outData.set(data.subarray(offset, offset + byteCount), outOffset);
            offset += byteCount;
        }
        return offset;
    }
}

Object.freeze(HDRLoader);
export default HDRLoader;
