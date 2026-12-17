import {mat4, vec3, vec4} from "gl-matrix";
import Camera2D from "../../camera/camera/Camera2D";
import OrthographicCamera from "../../camera/camera/OrthographicCamera";
import AView from "../../display/view/core/AView";

const point = vec3.create();
const pointMTX = mat4.create();
const viewProjection = mat4.create();
const invViewProjection = mat4.create();
const clipPoint = vec4.create();
/**
 * [KO] 화면의 2D 픽셀 좌표(`screenX`, `screenY`)를 뷰(`AView`)의 역 투영-뷰 행렬을 통해 3D 월드 좌표(`[x, y, z]`)로 변환합니다.
 * [EN] Converts 2D screen pixel coordinates (`screenX`, `screenY`) into 3D world coordinates (`[x, y, z]`) using the inverse view-projection matrix of the view (`AView`).
 *
 * ### Example
 * ```typescript
 * const [worldX, worldY, worldZ] = RedGPU.Math.screenToWorld(mouseX, mouseY, view);
 * ```
 *
 * @param screenX -
 * [KO] 캔버스 기준 화면 X 좌표 (CSS 픽셀 단위)
 * [EN] Canvas-relative screen X coordinate (in CSS pixels)
 * @param screenY -
 * [KO] 캔버스 기준 화면 Y 좌표 (CSS 픽셀 단위)
 * [EN] Canvas-relative screen Y coordinate (in CSS pixels)
 * @param view -
 * [KO] 변환 기준이 되는 `AView` 인스턴스
 * [EN] Target `AView` instance for transformation
 * @returns
 * [KO] 변환된 3D 월드 좌표 배열 (`[x, y, z]`)
 * [EN] Transformed 3D world coordinate array (`[x, y, z]`)
 * @see [Screen to World example](/RedGPU/examples/3d/coordinateTransformation/screenToWorld/)
 * @category Math
 */
const screenToWorld = (screenX: number, screenY: number, view: AView): [number, number, number] => {
    const {rawCamera, pixelRectArray, redGPUContext} = view;
    const scale = (window.devicePixelRatio || 1) * (redGPUContext?.renderScale || 1);
    const width = pixelRectArray[2];
    const height = pixelRectArray[3];
    const x = width > 0 ? 2.0 * (screenX * scale - pixelRectArray[0]) / width - 1 : 0;
    const y = height > 0 ? -2.0 * (screenY * scale - pixelRectArray[1]) / height + 1 : 0;

    mat4.multiply(viewProjection, view.noneJitterProjectionMatrix, rawCamera.viewMatrix);
    if (!mat4.invert(invViewProjection, viewProjection)) {
        return [rawCamera.x, rawCamera.y, rawCamera.z];
    }

    if (rawCamera instanceof OrthographicCamera || rawCamera instanceof Camera2D) {
        vec4.set(clipPoint, x, y, 0, 1);
        vec4.transformMat4(clipPoint, clipPoint, invViewProjection);
        const invW = clipPoint[3] !== 0 ? 1 / clipPoint[3] : 1;
        return [clipPoint[0] * invW, clipPoint[1] * invW, clipPoint[2] * invW];
    }

    vec3.set(point, x, y, 1);
    mat4.identity(pointMTX);
    mat4.translate(pointMTX, pointMTX, point);
    mat4.multiply(invViewProjection, invViewProjection, pointMTX);
    point[0] = invViewProjection[12];
    point[1] = invViewProjection[13];
    point[2] = invViewProjection[14];
    const w = viewProjection[12] * x + viewProjection[13] * y + viewProjection[15];
    if (w !== 0) {
        const invW = 1 / w;
        point[0] /= invW;
        point[1] /= invW;
        point[2] /= invW;
        point[0] = point[0] + rawCamera.x;
        point[1] = point[1] + rawCamera.y;
        point[2] = point[2] + rawCamera.z;
    }
    return [point[0], point[1], point[2]];
}
export default screenToWorld