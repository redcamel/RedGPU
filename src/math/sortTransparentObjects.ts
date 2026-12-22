type SortableRenderBundle = GPURenderBundle & {
    mesh?: {
        modelMatrix?: Float32Array | number[];
        x?: number;
        y?: number;
        z?: number;
    };
};

let distanceBuffer = new Float64Array(64);

function quickSortDescending(
    objects: GPURenderBundle[],
    distances: Float64Array,
    left: number,
    right: number
): void {
    while (left < right) {
        let i = left;
        let j = right;
        const pivot = distances[(left + right) >>> 1];
        while (i <= j) {
            while (distances[i] > pivot) i++;
            while (distances[j] < pivot) j--;
            if (i <= j) {
                const tmpDist = distances[i];
                distances[i] = distances[j];
                distances[j] = tmpDist;

                const tmpObj = objects[i];
                objects[i] = objects[j];
                objects[j] = tmpObj;

                i++;
                j--;
            }
        }
        if (j - left < right - i) {
            if (left < j) quickSortDescending(objects, distances, left, j);
            left = i;
        } else {
            if (i < right) quickSortDescending(objects, distances, i, right);
            right = j;
        }
    }
}

/**
 * [KO] 카메라 위치로부터의 월드 거리 제곱을 기준으로 투명 렌더링 번들(`GPURenderBundle`) 배열을 내림차순(먼 것부터 가까운 순서) 제자리 정렬합니다.
 * [EN] Sorts an array of transparent render bundles (`GPURenderBundle`) in-place in descending order (back-to-front) by squared world distance from the camera position.
 *
 * ### Example
 * ```typescript
 * const sortedBundles = RedGPU.Math.sortTransparentObjects(camera, transparentBundles);
 * ```
 *
 * @param cameraPos -
 * [KO] 카메라의 3D 월드 좌표 (`{ x: number, y: number, z: number }`)
 * [EN] 3D world coordinates of the camera (`{ x: number, y: number, z: number }`)
 * @param objects -
 * [KO] 정렬할 `Array<GPURenderBundle>` 배열
 * [EN] `Array<GPURenderBundle>` to sort
 * @returns
 * [KO] 카메라 거리 내림차순으로 정렬된 `Array<GPURenderBundle>` 배열
 * [EN] `Array<GPURenderBundle>` sorted in descending order of camera distance
 * @category Math
 */
function sortTransparentObjects(cameraPos: {
    x: number,
    y: number,
    z: number
}, objects: SortableRenderBundle[]): GPURenderBundle[] {
    const len = objects.length;
    if (len <= 1) return objects;

    if (distanceBuffer.length < len) {
        distanceBuffer = new Float64Array(Math.max(len, distanceBuffer.length * 2));
    }

    const {x: cameraX, y: cameraY, z: cameraZ} = cameraPos;
    const distances = distanceBuffer;

    for (let i = 0; i < len; i++) {
        const mesh = objects[i].mesh;
        const m = mesh?.modelMatrix;
        const worldX = m ? m[12] : (mesh?.x ?? 0);
        const worldY = m ? m[13] : (mesh?.y ?? 0);
        const worldZ = m ? m[14] : (mesh?.z ?? 0);
        const diffX = worldX - cameraX;
        const diffY = worldY - cameraY;
        const diffZ = worldZ - cameraZ;
        distances[i] = diffX * diffX + diffY * diffY + diffZ * diffZ;
    }

    quickSortDescending(objects, distances, 0, len - 1);
    return objects;
}

export default sortTransparentObjects;