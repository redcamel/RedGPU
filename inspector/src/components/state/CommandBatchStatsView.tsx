import React, {useMemo, useRef, useState} from 'react';
import {useInspectorStore} from '../../store';
import Section from '../common/Section';
import StatItem from '../common/StatItem';
import type {CommandBatchStats} from "@redgpu/src/commandEncoderManager/CommandEncoderManager";
import {THEME} from '../common/Theme';
import {
    AggregatedPassTiming,
    aggregatePassTimings,
    formatGpuTimeMs,
    GPUBottleneckLevel,
    makePassTimingKey
} from '../../utils/gpuProfilerUtils';

const getBarColor = (level: GPUBottleneckLevel): string => {
    if (level === 'critical') return THEME.colors.danger;
    if (level === 'warn') return THEME.colors.warning;
    return THEME.colors.gpu;
};

const ENCODER_COMMAND_HOLD_MS = 3000;

interface EncoderCommandDisplayEntry {
    label: string;
    count: number;
    active: boolean;
}

const buildHeldEncoderCommandEntries = (
    labels: string[],
    heldMap: Map<string, number>,
    now: number
): EncoderCommandDisplayEntry[] => {
    const currentCounts = new Map<string, number>();
    for (let i = 0; i < labels.length; i++) {
        const label = labels[i];
        currentCounts.set(label, (currentCounts.get(label) || 0) + 1);
        heldMap.set(label, now);
    }

    heldMap.forEach((lastSeen, label) => {
        if (now - lastSeen > ENCODER_COMMAND_HOLD_MS) {
            heldMap.delete(label);
        }
    });

    const result: EncoderCommandDisplayEntry[] = [];
    heldMap.forEach((_lastSeen, label) => {
        const count = currentCounts.get(label) || 0;
        result.push({label, count, active: count > 0});
    });
    return result;
};

const PassTimingRow = ({name, timing}: { name: string, timing?: AggregatedPassTiming }) => {
    if (!timing) {
        return (
            <div style={plainPassRowStyle} title={name}>
                <span style={plainDotStyle}/>
                <span style={listItemStyle}>{name}</span>
            </div>
        );
    }

    const barColor = getBarColor(timing.level);
    return (
        <div style={timingRowContainerStyle}>
            <div style={timingRowHeaderStyle}>
                <span style={passLabelGroupStyle} title={name}>
                    <span style={{...passDotStyle, backgroundColor: barColor}}/>
                    <span style={listItemStyle}>
                        {name}{timing.count > 1 ? ` (×${timing.count})` : ''}
                    </span>
                </span>
                <span style={{...timingValueStyle, color: barColor}}>
                    <span>{formatGpuTimeMs(timing.durationMs)}</span>
                    <span style={sharePercentStyle}>{timing.sharePercent.toFixed(0)}%</span>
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
    const lastUpdateTime = useInspectorStore(state => state.lastUpdateTime);
    const gpuProfilerEnabled = useInspectorStore(state => state.gpuProfilerEnabled);
    const totalGPUTimeMs = useInspectorStore(state => state.totalGPUTimeMs);
    const gpuPassTimings = useInspectorStore(state => state.gpuPassTimings);

    const commandBatchStats = statsProp !== undefined ? statsProp : storeStats;
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const recentEncoderCommandsRef = useRef<Map<string, Map<string, number>>>(new Map());

    const {aggregatedTimings, phaseTotals} = useMemo(() => {
        if (!gpuProfilerEnabled) {
            return {aggregatedTimings: null, phaseTotals: null};
        }
        const aggregated = aggregatePassTimings(gpuPassTimings, totalGPUTimeMs);
        const totals = new Map<string, number>();
        for (let i = 0; i < gpuPassTimings.length; i++) {
            const entry = gpuPassTimings[i];
            const duration = Number.isFinite(entry.durationMs) && entry.durationMs > 0 ? entry.durationMs : 0;
            totals.set(entry.phase, (totals.get(entry.phase) || 0) + duration);
        }
        return {aggregatedTimings: aggregated, phaseTotals: totals};
    }, [gpuProfilerEnabled, gpuPassTimings, totalGPUTimeMs]);

    const toggleExpanded = (phase: string, defaultExpanded: boolean) => {
        setExpanded(prev => {
            const current = prev[phase] !== undefined ? prev[phase] : defaultExpanded;
            return {...prev, [phase]: !current};
        });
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
                const defaultExpanded = totalPasses > 0;
                const isExpanded = expanded[phase] !== undefined ? expanded[phase] : defaultExpanded;
                const phaseDurationMs = phaseTotals?.get(phase);
                let heldMap = recentEncoderCommandsRef.current.get(phase);
                if (!heldMap) {
                    heldMap = new Map<string, number>();
                    recentEncoderCommandsRef.current.set(phase, heldMap);
                }
                const now = lastUpdateTime || performance.now();
                const encoderCommandEntries = buildHeldEncoderCommandEntries(stats['Encoder Commands'].list, heldMap, now);
                return (
                    <Section
                        key={phase}
                        title={`Batch: ${phase}`}
                        subTitle={
                            <span style={subTitleContentStyle}>
                                <span>
                                    {stats['Command Buffers']} {stats['Command Buffers'] === 1 ? 'Buffer' : 'Buffers'}, {totalPasses} {totalPasses === 1 ? 'Pass' : 'Passes'}
                                </span>
                                {phaseDurationMs !== undefined && (
                                    <span style={phaseTimeStyle}>{formatGpuTimeMs(phaseDurationMs)}</span>
                                )}
                            </span>
                        }
                        isExpanded={isExpanded}
                        onToggle={() => toggleExpanded(phase, defaultExpanded)}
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
                        <StatItem label="Encoder Commands" value={stats['Encoder Commands'].count}/>
                        {encoderCommandEntries.length > 0 && (
                            <div style={listStyle}>
                                {encoderCommandEntries.map((entry) => (
                                    <div
                                        key={entry.label}
                                        style={{
                                            ...plainPassRowStyle,
                                            opacity: entry.active ? 1 : 0.45,
                                            transition: 'opacity 0.2s ease'
                                        }}
                                        title={entry.active ? entry.label : `${entry.label} (async/periodic idle)`}
                                    >
                                        <span style={{
                                            ...plainDotStyle,
                                            backgroundColor: entry.active ? THEME.colors.primary : THEME.colors.mutedValue
                                        }}/>
                                        <span style={{
                                            ...listItemStyle,
                                            color: entry.active ? THEME.colors.value : THEME.colors.mutedValue
                                        }}>
                                            {entry.label}{entry.count > 1 ? ` (×${entry.count})` : ''}
                                        </span>
                                        {!entry.active && (
                                            <span style={idleTagStyle}>idle</span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </Section>
                )
            })}
        </>
    );
};
const subTitleContentStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px'
};

const phaseTimeStyle: React.CSSProperties = {
    color: THEME.colors.gpu,
    fontWeight: 600,
    paddingLeft: '6px',
    borderLeft: `1px solid ${THEME.colors.borderStrong}`
};

const listStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '9px',
    padding: '8px 10px',
    margin: '6px 0 10px 0',
    background: 'rgba(0, 0, 0, 0.24)',
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: '6px',
    fontSize: '11px',
    lineHeight: '1.35',
    color: THEME.colors.label
};

const plainPassRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    minWidth: 0
};

const plainDotStyle: React.CSSProperties = {
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    backgroundColor: THEME.colors.mutedValue,
    flexShrink: 0
};

const idleTagStyle: React.CSSProperties = {
    marginLeft: 'auto',
    fontSize: THEME.fontSize.xs,
    color: THEME.colors.mutedValue,
    fontStyle: 'italic',
    flexShrink: 0
};

const passLabelGroupStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    minWidth: 0,
    flex: 1
};

const passDotStyle: React.CSSProperties = {
    width: '5px',
    height: '5px',
    borderRadius: '50%',
    flexShrink: 0
};

const listItemStyle: React.CSSProperties = {
    color: THEME.colors.secondaryValue,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0
};

const timingRowContainerStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px'
};

const timingRowHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px'
};

const timingValueStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '11px',
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
    flexShrink: 0
};

const sharePercentStyle: React.CSSProperties = {
    fontSize: '10px',
    fontWeight: 500,
    opacity: 0.78,
    minWidth: '28px',
    textAlign: 'right'
};

const barTrackStyle: React.CSSProperties = {
    height: '4px',
    width: '100%',
    background: 'rgba(255, 255, 255, 0.07)',
    borderRadius: '999px',
    overflow: 'hidden'
};

const barFillStyle: React.CSSProperties = {
    height: '100%',
    borderRadius: '999px',
    transition: 'width 0.15s ease'
};

const noItemStyle: React.CSSProperties = {
    padding: '10px 14px',
    fontSize: THEME.fontSize.small,
    color: THEME.colors.mutedValue,
    fontStyle: 'italic'
};

export default CommandBatchStatsView;
