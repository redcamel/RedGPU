/**
 * [KO] Shadow Atlas 내 단일 타일의 픽셀 영역과 정규화 UV 영역을 담는 재사용 구조체입니다.
 * [EN] Reusable structure holding pixel coordinates and normalized UV bounds for a single Shadow Atlas tile.
 *
 * @category Shadow
 */
export interface LocalShadowTileRect {
    pixelX: number;
    pixelY: number;
    pixelSize: number;
    uvOffsetX: number;
    uvOffsetY: number;
    uvScaleX: number;
    uvScaleY: number;
}

/**
 * [KO] 단일 2D Shadow Atlas 내에서 다양한 해상도(`128`~`1024`)의 타일을 결정론적으로 패킹하는 Zero-GC Shelf 패커입니다.
 * [EN] Deterministic Zero-GC shelf packer for allocating variable-resolution (`128`–`1024`) tiles within a single 2D Shadow Atlas.
 *
 * @category Shadow
 */
class LocalShadowAtlasPacker {
    #atlasSize: number = 2048;
    #cursorX: number = 0;
    #cursorY: number = 0;
    #rowHeight: number = 0;

    /**
     * [KO] 지정된 아틀라스 해상도로 패커 상태를 초기화합니다.
     * [EN] Resets the packer state for the given atlas resolution.
     *
     * @param atlasSize -
     * [KO] 아틀라스 가로·세로 픽셀 크기 (정사각형)
     * [EN] Square atlas resolution in pixels
     */
    reset(atlasSize: number): void {
        this.#atlasSize = atlasSize;
        this.#cursorX = 0;
        this.#cursorY = 0;
        this.#rowHeight = 0;
    }

    /**
     * [KO] 지정된 크기의 정사각형 타일 1개를 아틀라스에 할당합니다. 공간이 부족하면 `false`를 반환합니다.
     * [EN] Allocates a single square tile of the requested size in the atlas. Returns `false` if space is exhausted.
     *
     * @param tileSize -
     * [KO] 요청 타일 픽셀 크기
     * [EN] Requested tile size in pixels
     * @param out -
     * [KO] 할당 결과를 기록할 재사용 `LocalShadowTileRect` 객체
     * [EN] Reusable `LocalShadowTileRect` object to write the allocated bounds into
     * @returns
     * [KO] 할당 성공 여부
     * [EN] Whether allocation succeeded
     */
    allocate(tileSize: number, out: LocalShadowTileRect): boolean {
        const atlasSize = this.#atlasSize;
        if (tileSize <= 0 || tileSize > atlasSize) return false;

        if (this.#cursorX + tileSize > atlasSize) {
            this.#cursorX = 0;
            this.#cursorY += this.#rowHeight;
            this.#rowHeight = 0;
        }

        if (this.#cursorY + tileSize > atlasSize) {
            return false;
        }

        const invAtlas = 1.0 / atlasSize;
        out.pixelX = this.#cursorX;
        out.pixelY = this.#cursorY;
        out.pixelSize = tileSize;
        out.uvOffsetX = this.#cursorX * invAtlas;
        out.uvOffsetY = this.#cursorY * invAtlas;
        out.uvScaleX = tileSize * invAtlas;
        out.uvScaleY = tileSize * invAtlas;

        this.#cursorX += tileSize;
        if (tileSize > this.#rowHeight) {
            this.#rowHeight = tileSize;
        }
        return true;
    }

    /**
     * [KO] 연속된 N개 타일을 원자적으로 할당할 수 있는지 확인하고 할당합니다. (PointLight 6면용)
     * [EN] Atomically allocates N consecutive tiles or rolls back without partial allocation. (For 6-face PointLights)
     *
     * @param count -
     * [KO] 연속 할당할 타일 개수
     * [EN] Number of consecutive tiles to allocate
     * @param tileSize -
     * [KO] 각 타일의 픽셀 크기
     * [EN] Pixel size of each tile
     * @param outList -
     * [KO] 할당 결과를 기록할 재사용 배열
     * [EN] Reusable array to write allocated tile rects into
     * @param startOffset -
     * [KO] `outList` 내 기록 시작 인덱스
     * [EN] Start index in `outList`
     * @returns
     * [KO] 전체 할당 성공 여부
     * [EN] Whether all N tiles were allocated
     */
    allocateBatch(
        count: number,
        tileSize: number,
        outList: LocalShadowTileRect[],
        startOffset: number
    ): boolean {
        const savedX = this.#cursorX;
        const savedY = this.#cursorY;
        const savedRowH = this.#rowHeight;

        for (let i = 0; i < count; i++) {
            const target = outList[startOffset + i];
            if (!target || !this.allocate(tileSize, target)) {
                this.#cursorX = savedX;
                this.#cursorY = savedY;
                this.#rowHeight = savedRowH;
                return false;
            }
        }
        return true;
    }
}

Object.freeze(LocalShadowAtlasPacker);
export default LocalShadowAtlasPacker;
