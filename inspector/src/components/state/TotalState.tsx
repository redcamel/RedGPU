import {memo} from 'react';
import {useInspectorStore} from '../../store';
import formatBytes from '@redgpu/src/utils/formatBytes';
import Section from "../common/Section";
import StatItem from "../common/StatItem";
import {THEME} from "../common/Theme";
import {formatGpuTimeMs} from "../../utils/gpuProfilerUtils";

/**
 * [KO] 엔진의 전반적인 상태 통계를 표시하는 컴포넌트입니다.
 */
const TotalState = memo(() => {
    const totalNum3DGroups = useInspectorStore(state => state.totalNum3DGroups);
    const totalNum3DObjects = useInspectorStore(state => state.totalNum3DObjects);
    const totalNumInstances = useInspectorStore(state => state.totalNumInstances);
    const totalNumDrawCalls = useInspectorStore(state => state.totalNumDrawCalls);
    const totalNumTriangles = useInspectorStore(state => state.totalNumTriangles);
    const totalNumPoints = useInspectorStore(state => state.totalNumPoints);
    const totalUsedVideoMemory = useInspectorStore(state => state.totalUsedVideoMemory);
    const gpuProfilerSupported = useInspectorStore(state => state.gpuProfilerSupported);
    const gpuProfilerEnabled = useInspectorStore(state => state.gpuProfilerEnabled);
    const emaTotalGPUTimeMs = useInspectorStore(state => state.emaTotalGPUTimeMs);

    const gpuTimeDisplay = !gpuProfilerSupported
        ? 'Not Supported'
        : (gpuProfilerEnabled ? formatGpuTimeMs(emaTotalGPUTimeMs) : 'OFF');
    const gpuTimeColor = !gpuProfilerSupported
        ? THEME.colors.mutedValue
        : (gpuProfilerEnabled ? THEME.colors.gpu : THEME.colors.label);

    return (
        <Section title="Total State">
            <StatItem label="Groups" value={totalNum3DGroups}/>
            <StatItem label="Objects" value={totalNum3DObjects}/>
            <StatItem label="Instances" value={totalNumInstances}/>
            <StatItem label="Draw Calls" value={totalNumDrawCalls} color={THEME.colors.primary} isBold/>
            <StatItem label="Triangles" value={totalNumTriangles.toLocaleString()}/>
            <StatItem label="Points" value={totalNumPoints.toLocaleString()}/>
            <StatItem label="Video Memory" value={formatBytes(totalUsedVideoMemory)} color={THEME.colors.primary}
                      isBold/>
            <StatItem label="GPU Time" value={gpuTimeDisplay} color={gpuTimeColor} isBold={gpuProfilerEnabled}/>
        </Section>
    );
});

export default TotalState;
