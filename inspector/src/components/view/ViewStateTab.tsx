import Section from "../common/Section";
import StatItem from "../common/StatItem";
import StatBoolItem from "../common/StatBoolItem";
import Divider from "../common/Divider";
import formatBytes from "@redgpu/src/utils/formatBytes";
import type View3D from "@redgpu/src/display/view/View3D";
import {formatNumber} from "../../utils/format";
import {THEME} from "../common/Theme";

/**
 * [KO] 뷰의 렌더링 상태 및 기본 설정을 표시하는 탭 컴포넌트입니다.
 * [EN] Tab component that displays the rendering state and basic settings of a view.
 */
const ViewStateTab = ({view}: { view: View3D, lastUpdateTime?: number }) => {
    const {
        renderViewStateData,
        rawCamera,
        useFrustumCulling,
        useDistanceCulling,
        camera
    } = view;
    const {
        usedVideoMemory,
        viewRenderCPURecordingTime,
        viewportSize,
        renderResults
    } = renderViewStateData;

    const {
        num3DGroups,
        num3DObjects,
        numInstances,
        numDrawCalls,
        numTriangles,
        numPoints
    } = renderResults;

    const {x, y, width, height, pixelRectArray} = viewportSize;

    return (
        <>
            <Section title="Rendering Statistics">
                <StatItem label="View Video Memory" value={formatBytes(usedVideoMemory)} color={THEME.colors.primary}
                          isBold={true}/>
                <StatItem label="CPU Recording Time" value={`${viewRenderCPURecordingTime.toFixed(2)} ms`}/>
                <StatItem label="Groups" value={num3DGroups.toLocaleString()}/>
                <StatItem label="Objects" value={num3DObjects.toLocaleString()}/>
                <StatItem label="Instances" value={numInstances.toLocaleString()}/>
                <StatItem label="Draw Calls" value={numDrawCalls.toLocaleString()} color={THEME.colors.primary} isBold/>
                <StatItem label="Triangles" value={numTriangles.toLocaleString()}/>
                <StatItem label="Points" value={numPoints.toLocaleString()}/>
            </Section>

            <Section title="Culling Settings">
                <StatBoolItem label="Frustum Culling" value={useFrustumCulling}/>
                <StatBoolItem label="Distance Culling" value={useDistanceCulling}/>
            </Section>

            <Section title="Viewport">
                <StatItem label="Position (x, y)" value={`${formatNumber(x)}, ${formatNumber(y)}`}/>
                <StatItem label="Size (w × h)" value={`${width} × ${height}`}/>
                <StatItem label="Pixel Rect" value={`[${pixelRectArray.join(', ')}]`}/>
            </Section>

            {camera && ('camera' in camera && (camera as {
                camera?: unknown
            }).camera !== camera) && (
                <Section title={'Controller'} subTitle={camera.name}>
                    {camera['distance'] !== undefined &&
                        <StatItem label="Distance" value={formatNumber(camera['distance'])}/>}
                    {camera['pan'] !== undefined && <StatItem label="Pan" value={formatNumber(camera['pan'])}/>}
                    {camera['tilt'] !== undefined && <StatItem label="Tilt" value={formatNumber(camera['tilt'])}/>}
                    {camera['zoom'] !== undefined && <StatItem label="Zoom" value={formatNumber(camera['zoom'])}/>}
                    {camera['centerX'] !== undefined && (
                        <StatItem label="Center"
                                  value={`${formatNumber(camera['centerX'])}, ${formatNumber(camera['centerY'])}, ${formatNumber(camera['centerZ'])}`}/>
                    )}
                    {camera['targetX'] !== undefined && (
                        <StatItem label="Target"
                                  value={`${formatNumber(camera['targetX'])}, ${formatNumber(camera['targetY'] || 0)}, ${formatNumber(camera['targetZ'])}`}/>
                    )}
                </Section>
            )}

            <Section title={'Camera'} subTitle={rawCamera.name}>
                <StatItem label="Position"
                          value={`${formatNumber(rawCamera.x)}, ${formatNumber(rawCamera.y)}, ${formatNumber(rawCamera.z || 0)}`}/>
                {rawCamera['rotationX'] !== undefined && (
                    <StatItem label="Rotation"
                              value={`${formatNumber(rawCamera['rotationX'])}, ${formatNumber(rawCamera['rotationY'])}, ${formatNumber(rawCamera['rotationZ'])}`}/>
                )}
                {rawCamera['fieldOfView'] !== undefined &&
                    <StatItem label="Field of View" value={formatNumber(rawCamera['fieldOfView'])}/>}
                {rawCamera['zoom'] !== undefined &&
                    <StatItem label="Zoom" value={formatNumber(rawCamera['zoom'])}/>}
                {rawCamera['nearClipping'] !== undefined &&
                    <StatItem label="Near Clipping" value={formatNumber(rawCamera['nearClipping'])}/>}
                {rawCamera['farClipping'] !== undefined &&
                    <StatItem label="Far Clipping" value={formatNumber(rawCamera['farClipping'])}/>}
                {rawCamera['top'] !== undefined && (
                    <StatItem label="Top / Bottom"
                              value={`${formatNumber(rawCamera['top'])}, ${formatNumber(rawCamera['bottom'])}`}/>
                )}
                {rawCamera['left'] !== undefined && (
                    <StatItem label="Left / Right"
                              value={`${formatNumber(rawCamera['left'])}, ${formatNumber(rawCamera['right'])}`}/>
                )}
                <Divider/>
                <StatBoolItem label="Auto Exposure" value={rawCamera.useAutoExposure}/>
                <StatItem label="EV100" value={formatNumber(rawCamera.ev100)}/>

                {!rawCamera.useAutoExposure && (
                    <>
                        <StatItem label="Aperture" value={`f/${formatNumber(rawCamera.aperture)}`}/>
                        <StatItem label="Shutter Speed"
                                  value={rawCamera.shutterSpeed >= 1 ? `${formatNumber(rawCamera.shutterSpeed)}s` : `1/${Math.round(1 / rawCamera.shutterSpeed)}s`}/>
                        <StatItem label="ISO" value={rawCamera.iso}/>
                    </>
                )}
            </Section>
        </>
    );
};

export default ViewStateTab;
