import React, {useState} from 'react';
import {useInspectorStore} from '../../store';
import Section from "../common/Section";
import StatItem from "../common/StatItem";
import StatBoolItem from "../common/StatBoolItem";
import formatBytes from "@redgpu/src/utils/formatBytes";
import type View3D from "@redgpu/src/display/view/View3D";
import PropertyInspector from "../common/PropertyInspector";
import ToggleButton from "../common/ToggleButton";
import {THEME} from "../common/Theme";
import Divider from "../common/Divider";
import ToneMappingView from "./ToneMappingView";

/**
 * [KO] 뷰의 후처리 효과 설정을 표시하는 탭 컴포넌트입니다.
 * [EN] Tab component that displays the post-processing effect settings of a view.
 */
const ViewPostEffectsTab = ({view}: { view: View3D, lastUpdateTime?: number }) => {
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const {postEffectManager, builtInEffectManager, rawCamera} = view;

    if (!redGPUContext || !postEffectManager) {
        return <div style={placeholderStyle}>PostEffectManager not available</div>;
    }

    const {antialiasingManager} = redGPUContext;
    const {texturePool} = postEffectManager;

    return (
        <>
            <Section title="General">
                <StatItem label="Video Memory Size" value={formatBytes(postEffectManager.videoMemorySize)}/>
                <StatItem label="Texture Pool (Total)" value={texturePool.totalCount}/>
                <StatItem label="Peak Concurrent" value={texturePool.peakActiveCount}/>
                <Divider/>
                <StatItem label="Pool Hit Rate" value={`${(texturePool.hitRate * 100).toFixed(1)}%`}/>
                <StatItem label="Total Allocations" value={texturePool.allocationCount}/>
                <StatItem label="Peak Concurrent" value={texturePool.peakActiveCount}/>
                <Divider/>
                <div style={poolHeadingStyle}>Pool Breakdown</div>
                {texturePool.getDetails().map((detail, index) => (
                    <div key={index} style={poolRowStyle}>
                        <div style={{color: THEME.colors.value, fontWeight: 600}}>{detail.key}</div>
                        <div style={{color: THEME.colors.label, fontVariantNumeric: 'tabular-nums'}}>
                            <span>Total: {detail.total}</span>
                        </div>
                    </div>
                ))}
            </Section>

            <Section title="Built-in Effects">
                <StatBoolItem label="useFXAA" value={antialiasingManager.useFXAA}/>
                <StatBoolItem label="useTAA" value={antialiasingManager.useTAA}/>
                <StatBoolItem label="useSSAO" value={builtInEffectManager.useSSAO}/>
                <StatBoolItem label="useSSR" value={builtInEffectManager.useSSR}/>
                <StatBoolItem label="useDOF" value={builtInEffectManager.useDOF}/>
                <StatBoolItem label="useBloom" value={builtInEffectManager.useBloom}/>
                <StatBoolItem label="Auto Exposure" value={rawCamera.useAutoExposure}/>
                <StatBoolItem label="Sky Atmosphere" value={!!view.skyAtmosphere}/>
                <Divider/>
                <ToneMappingView view={view}/>
            </Section>

            <Section title={`Custom Effects (${postEffectManager.effectList.length})`}>
                {postEffectManager.effectList.map((effect, i: number) => (
                    <CollapsibleEffect key={i} effect={effect} index={i}/>
                ))}
                {postEffectManager.effectList.length === 0 && (
                    <div style={placeholderStyle}>No custom effects added.</div>
                )}
            </Section>
        </>
    );
};

interface PostEffectInspectable {
    name?: string;
    effectName?: string;
    label?: string;
}

const resolveEffectLabel = (effect: PostEffectInspectable, index: number): string => {
    return effect.name || effect.effectName || effect.label || `Effect #${index + 1}`;
};

/**
 * [KO] 개별 효과를 접고 펼칠 수 있는 컴포넌트입니다.
 * [EN] Component that can expand and collapse individual effects.
 */
const CollapsibleEffect = ({effect, index}: { effect: PostEffectInspectable, index: number }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div style={effectContainerStyle}>
            <div
                onClick={() => setIsExpanded(!isExpanded)}
                style={effectHeaderStyle}
            >
                <ToggleButton isExpanded={isExpanded} style={{marginRight: '8px'}}/>
                <span style={effectNameStyle}>{resolveEffectLabel(effect, index)}</span>
            </div>
            {isExpanded && (
                <div style={effectContentStyle}>
                    <PropertyInspector target={effect}/>
                </div>
            )}
        </div>
    );
};

// Styles
const poolHeadingStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.xs,
    fontWeight: 600,
    letterSpacing: THEME.letterSpacing.wide,
    textTransform: 'uppercase',
    color: THEME.colors.mutedValue,
    marginBottom: THEME.spacing.sm,
    paddingLeft: '2px'
};

const poolRowStyle: React.CSSProperties = {
    padding: '6px 10px',
    background: THEME.colors.surfaceElevated,
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: THEME.radius.sm,
    marginBottom: THEME.spacing.sm,
    fontSize: THEME.fontSize.small,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
};

const placeholderStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.small,
    color: THEME.colors.mutedValue,
    fontStyle: 'italic'
};

const effectContainerStyle: React.CSSProperties = {
    marginBottom: THEME.spacing.md,
    background: THEME.colors.surfaceElevated,
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: THEME.radius.md,
    overflow: 'hidden'
};

const effectHeaderStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: THEME.spacing.md,
    padding: '8px 10px',
    cursor: 'pointer',
    userSelect: 'none',
    fontSize: THEME.fontSize.content
};

const effectNameStyle: React.CSSProperties = {
    fontWeight: 600,
    color: THEME.colors.value
};

const effectContentStyle: React.CSSProperties = {
    padding: '8px 10px',
    borderTop: `1px solid ${THEME.colors.border}`
};

export default ViewPostEffectsTab;
