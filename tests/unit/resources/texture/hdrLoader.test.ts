import {afterEach, describe, expect, it, vi} from 'vitest';
import HDRLoader from '../../../../src/resources/texture/hdr/HDRLoader';

const encodeAscii = (text: string): number[] => Array.from(text, (ch) => ch.charCodeAt(0));

const buildSyntheticHDR = (width: number, height: number, pixels: Uint8Array, useRLE: boolean): Uint8Array => {
    const header = encodeAscii(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`);
    const body: number[] = [];

    for (let y = 0; y < height; y++) {
        const rowOffset = y * width * 4;
        if (useRLE) {
            // New-style RLE scanline header
            body.push(0x02, 0x02, (width >> 8) & 0xff, width & 0xff);
            for (let ch = 0; ch < 4; ch++) {
                // Use literal run for first pixel and RLE run if remaining pixels match, or literal block
                body.push(width);
                for (let x = 0; x < width; x++) {
                    body.push(pixels[rowOffset + x * 4 + ch]);
                }
            }
        } else {
            for (let i = 0; i < width * 4; i++) {
                body.push(pixels[rowOffset + i]);
            }
        }
    }

    return new Uint8Array([...header, ...body]);
};

const mockFetchWithBytes = (bytes: Uint8Array) => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    })));
};

describe('Phase 10 HDRLoader (In-Place RLE + EXP_LUT + Raw RGBE)', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('New-style RLE 압축 HDR을 loadHDRRawRGBE 및 loadHDRFile로 무오차 디코딩해야 한다', async () => {
        const width = 4;
        const height = 2;
        const pixels = new Uint8Array([
            // row 0: (128, 64, 32, e=136 => scale=1.0), (0,0,0,e=0 => black), (255,128,0,e=137 => scale=2.0), (10,20,30,e=128 => scale=1/256)
            128, 64, 32, 136,
            0, 0, 0, 0,
            255, 128, 0, 137,
            10, 20, 30, 128,
            // row 1: repeated values
            200, 100, 50, 136,
            200, 100, 50, 136,
            200, 100, 50, 136,
            200, 100, 50, 136,
        ]);

        const hdrBytes = buildSyntheticHDR(width, height, pixels, true);
        mockFetchWithBytes(hdrBytes);

        const loader = new HDRLoader(false);
        const raw = await loader.loadHDRRawRGBE('https://example.com/env.hdr?v=1#hash');
        expect(raw.width).toBe(width);
        expect(raw.height).toBe(height);
        expect(raw.data).toEqual(pixels);

        const decoded = await loader.loadHDRFile('https://example.com/env.hdr?v=1#hash');
        expect(decoded.width).toBe(width);
        expect(decoded.height).toBe(height);
        // pixel 0: scale = 2^(136-136) = 1.0
        expect(decoded.data[0]).toBeCloseTo(128, 5);
        expect(decoded.data[1]).toBeCloseTo(64, 5);
        expect(decoded.data[2]).toBeCloseTo(32, 5);
        expect(decoded.data[3]).toBe(1);
        // pixel 1: e === 0 -> black
        expect(decoded.data[4]).toBe(0);
        expect(decoded.data[5]).toBe(0);
        expect(decoded.data[6]).toBe(0);
        expect(decoded.data[7]).toBe(1);
        // pixel 2: scale = 2^(137-136) = 2.0
        expect(decoded.data[8]).toBeCloseTo(510, 5);
        expect(decoded.data[9]).toBeCloseTo(256, 5);
        expect(decoded.data[10]).toBe(0);
        expect(decoded.data[11]).toBe(1);
        // pixel 3: scale = 2^(128-136) = 1/256
        expect(decoded.data[12]).toBeCloseTo(10 / 256, 6);
        expect(decoded.data[13]).toBeCloseTo(20 / 256, 6);
        expect(decoded.data[14]).toBeCloseTo(30 / 256, 6);
        expect(decoded.data[15]).toBe(1);
    });

    it('비압축 RGBE HDR을 In-Place로 정확히 복사해야 한다', async () => {
        const width = 3;
        const height = 2;
        const pixels = new Uint8Array([
            10, 20, 30, 136, 40, 50, 60, 136, 70, 80, 90, 136,
            100, 110, 120, 135, 130, 140, 150, 137, 0, 0, 0, 0,
        ]);

        const hdrBytes = buildSyntheticHDR(width, height, pixels, false);
        mockFetchWithBytes(hdrBytes);

        const loader = new HDRLoader(false);
        const raw = await loader.loadHDRRawRGBE('test.hdr');
        expect(raw.width).toBe(3);
        expect(raw.height).toBe(2);
        expect(raw.data).toEqual(pixels);
    });

    it('손상된 RLE 스트림(zero run length)에서 무한 루프 없이 즉시 에러를 던져야 한다', async () => {
        const header = encodeAscii('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 4\n');
        // New-style RLE header for width=4 followed by invalid code=0
        const corrupted = new Uint8Array([...header, 0x02, 0x02, 0x00, 0x04, 0x00, 0x00, 0x00, 0x00]);
        mockFetchWithBytes(corrupted);

        const loader = new HDRLoader(false);
        await expect(loader.loadHDRRawRGBE('corrupted.hdr')).rejects.toThrow(/Invalid RGBE RLE/);
    });
});
