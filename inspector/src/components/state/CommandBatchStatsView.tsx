import React, {useMemo, useState} from 'react';
import {useInspectorStore} from '../../store';
import Section from '../common/Section';
import StatItem from '../common/StatItem';
import type {CommandBatchStats} from "@redgpu/src/commandEncoderManager/CommandEncoderManager";
import {
    AggregatedPassTiming,
    aggregatePassTimings,
    formatGpuTimeMs,
    GPUBottleneckLevel,
    makePassTimingKey
} from '../../utils/gpuProfilerUtils';

const getBarColor = (level: GPUBottleneckLevel): string => {
    if (level === 'critical') return '#ef4444';
    if (level === 'warn') return '#f59e0b';
    return '#a855f7';
};

const PassTimingRow = ({name, timing}: { name: string, timing?: AggregatedPassTiming }) => {
    if (!timing) {
        return <div style={listItemStyle}>- {name}</div>;
    }

    const barColor = getBarColor(timing.level);
    return (
        <div style={timingRowContainerStyle}>
            <div style={timingRowHeaderStyle}>
                <span style={listItemStyle} title={name}>
                    - {name}{timing.count > 1 ? ` (×${timing.count})` : ''}
                </span>
                <span style={{...timingValueStyle, color: barColor}}>
                    {formatGpuTimeMs(timing.durationMs)} ({timing.sharePercent.toFixed(0)}%)
                </span>
            </div>
            <div style={barTrackStyle}>
                <div style={{
                    ...barFillStyle,
                    width: `${Math.max(2, timing.sharePercent)}%`,
                    backgroundColor: barColor
                }}/>
            </div>
        </div>
    );
};

/**
 * [KO] GPU 커맨드 배치 통계를 표시하는 컴포넌트입니다.
 * [EN] Component that displays GPU command batch statistics.
 */
const CommandBatchStatsView = ({statsProp}: { statsProp?: CommandBatchStats | null }) => {
    const storeStats = useInspectorStore(state => state.commandBatchStats);
    const gpuProfilerEnabled = useInspectorStore(state => state.gpuProfilerEnabled);
    const totalGPUTimeMs = useInspectorStore(state => state.totalGPUTimeMs);
    const gpuPassTimings = useInspectorStore(state => state.gpuPassTimings);

    const commandBatchStats = statsProp !== undefined ? statsProp : storeStats;
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});

    const aggregatedTimings = useMemo(
        () => (gpuProfilerEnabled ? aggregatePassTimings(gpuPassTimings, totalGPUTimeMs) : null),
        [gpuProfilerEnabled, gpuPassTimings, totalGPUTimeMs]
    );

    const toggleExpanded = (phase: string) => {
        // [KO] 값이 없으면(기본상태) true이므로, 반전시키기 위해 undefined/null 체크 후 처리
        setExpanded(prev => ({...prev, [phase]: prev[phase] === false}));
    };

    if (!commandBatchStats || (Object.keys(commandBatchStats.phases).length === 0 && commandBatchStats.deferredDestroyCount === 0)) {
        return <div style={noItemStyle}>No command batch stats available.</div>;
    }

    return (
        <>
            <Section title="Global Batch Stats" isExpanded={true}>
                <StatItem label="Deferred Destroys" value={commandBatchStats.deferredDestroyCount}/>
            </Section>
            {Object.entries(commandBatchStats.phases).map(([phase, stats]) => {
                const totalPasses = stats['Render Passes'].count + stats['Compute Passes'].count;
                // [KO] 기본값을 true(펼침)로 설정하기 위해 명시적으로 false인 경우만 체크
                const isExpanded = expanded[phase] !== false;
                return (
                    <Section
                        key={phase}
                        title={`Batch: ${phase}`}
                        subTitle={`${stats['Command Buffers']} Buffers, ${totalPasses} Passes`}
                        isExpanded={isExpanded}
                        onToggle={() => toggleExpanded(phase)}
                    >
                        <StatItem label="Command Buffers" value={stats['Command Buffers']}/>
                        <StatItem label="Render Passes" value={stats['Render Passes'].count}/>
                        {stats['Render Passes'].list.length > 0 && (
                            <div style={listStyle}>
                                {stats['Render Passes'].list.map((name, i) => (
                                    <PassTimingRow
                                        key={i}
                                        name={name}
                                        timing={aggregatedTimings?.get(makePassTimingKey(phase, 'render', name))}
                                    />
                                ))}
                            </div>
                        )}
                        <StatItem label="Compute Passes" value={stats['Compute Passes'].count}/>
                        {stats['Compute Passes'].list.length > 0 && (
                            <div style={listStyle}>
                                {stats['Compute Passes'].list.map((name, i) => (
                                    <PassTimingRow
                                        key={i}
                                        name={name}
                                        timing={aggregatedTimings?.get(makePassTimingKey(phase, 'compute', name))}
                                    />
                                ))}
                            </div>
                        )}
                        <StatItem label="Raw Usages" value={stats['Raw Usages']}/>
                    </Section>
                )
            })}
        </>
    );
};
const listStyle: React.CSSProperties = {
    paddingLeft: '12px',
    marginBottom: '8px',
    fontSize: '11px',
    lineHeight: '1.4',
    color: '#666'
};

const listItemStyle: React.CSSProperties = {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0
};

const timingRowContainerStyle: React.CSSProperties = {
    marginBottom: '4px'
};

const timingRowHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
    color: '#bbb'
};

const timingValueStyle: React.CSSProperties = {
    fontSize: '10px',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
    flexShrink: 0
};

const barTrackStyle: React.CSSProperties = {
    height: '3px',
    width: '100%',
    background: 'rgba(255, 255, 255, 0.08)',
    borderRadius: '2px',
    overflow: 'hidden',
    marginTop: '2px'
};

const barFillStyle: React.CSSProperties = {
    height: '100%',
    borderRadius: '2px'
};

const noItemStyle: React.CSSProperties = {
    padding: '8px 16px',
    fontSize: '10px',
    color: '#666',
    fontStyle: 'italic'
};

export default CommandBatchStatsView;
