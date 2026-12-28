import React, {useState} from 'react';
import {useInspectorStore} from '../../store';
import Section from "../common/Section";
import StatItem from "../common/StatItem";
import StatRGBAItem from "../common/StatRGBAItem";
import StatBoolItem from "../common/StatBoolItem";
import {formatNumber} from "../../utils/format";
import formatBytes from "@redgpu/src/utils/formatBytes";
import {THEME} from "../common/Theme";


/**
 * [KO] RedGPUContext의 상세 정보를 표시하는 컴포넌트입니다.
 * [EN] Component that displays detailed information about RedGPUContext.
 */
const RedGPUContextView = () => {
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    // [KO] 200ms 주기 통계 틱을 구독하여 리사이즈·renderScale·backgroundColor·AA 변경을 실시간 반영
    useInspectorStore(state => state.lastUpdateTime);
    const [showFeatures, setShowFeatures] = useState(false);
    const [showLimits, setShowLimits] = useState(false);

    if (!redGPUContext) {
        return <div style={placeholderStyle}>RedGPUContext not initialized</div>;
    }

    const {detector, htmlCanvas, width, height, backgroundColor, antialiasingManager, sizeManager} = redGPUContext;
    const pixelRectArray = sizeManager.pixelRectArray;
    const adapterInfo = detector.adapterInfo;
    const activeFeatureCount = Object.values(detector.activeFeatures).filter(Boolean).length;
    const supportedFeatureCount = Object.values(detector.supportedFeatures).filter(Boolean).length;
    const supportedLimitsCount = detector.supportedLimits
        ? Object.getOwnPropertyNames(Object.getPrototypeOf(detector.supportedLimits))
            .filter(key => typeof (detector.supportedLimits as unknown as Record<string, unknown>)[key] === 'number').length
        : 0;

    return (
        <div style={containerStyle}>

            <Section title="Context Info">
                <StatItem label="Width" value={formatNumber(width)}/>
                <StatItem label="Height" value={formatNumber(height)}/>
                <StatItem label="Pixel Rect" value={`[${pixelRectArray.map(v => formatNumber(v, 0)).join(', ')}]`}
                          color={THEME.colors.primary}/>
                <StatItem label="Canvas Size"
                          value={`${formatNumber(htmlCanvas.clientWidth, 0)} × ${formatNumber(htmlCanvas.clientHeight, 0)}`}/>
                <StatItem label="Device Pixel Ratio" value={formatNumber(window.devicePixelRatio)}/>
                <StatItem label="Render Scale" value={formatNumber(redGPUContext.renderScale)}/>
                <StatItem label="Alpha Mode" value={redGPUContext.alphaMode}/>
                <StatRGBAItem label="Background Color" value={[...backgroundColor.rgba]}/>
            </Section>

            <Section title="Antialiasing">
                <StatBoolItem label="MSAA" value={antialiasingManager.useMSAA}/>
                <StatBoolItem label="FXAA" value={antialiasingManager.useFXAA}/>
                <StatBoolItem label="TAA" value={antialiasingManager.useTAA}/>
            </Section>

            <Section title="Environment">
                <StatItem label="Platform" value={detector.isIOS ? 'iOS' : detector.isAndroid ? 'Android' : detector.isMobile ? 'Mobile' : 'Desktop'}/>
                <StatItem label="Browser" value={detector.isChromium ? 'Chromium' : detector.isSafari ? 'Safari' : detector.isFirefox ? 'Firefox' : 'Unknown'}/>
                <StatItem label="CPU Cores" value={detector.hardwareConcurrency}/>
                <StatItem label="Device Memory" value={`~${detector.deviceMemory}GB`}/>
                <div style={userAgentStyle}>
                    <div style={labelStyle}>User Agent</div>
                    <div style={userAgentValueStyle}>{detector.userAgent}</div>
                </div>
            </Section>

            <Section title="Adapter Info">
                <StatItem label="Vendor" value={adapterInfo.vendor}/>
                <StatItem label="Architecture" value={adapterInfo.architecture}/>
                <StatItem label="Device" value={adapterInfo.device}/>
                <StatItem label="Description" value={adapterInfo.description}/>
                <StatBoolItem label="Fallback" value={detector.isFallbackAdapter} trueLabel="Yes" falseLabel="No"/>
            </Section>

            <Section
                title="GPU Features"
                subTitle={
                    <span style={{display: 'inline-flex', alignItems: 'center', gap: '4px'}}>
                        <strong style={{color: THEME.colors.success, fontWeight: 700}}>{activeFeatureCount}</strong>
                        <span>active</span>
                        <span style={{color: THEME.colors.borderStrong}}>/</span>
                        <strong style={{color: THEME.colors.value, fontWeight: 600}}>{supportedFeatureCount}</strong>
                        <span>supported</span>
                    </span>
                }
                isExpanded={showFeatures}
                onToggle={() => setShowFeatures(prev => !prev)}
            >
                <table style={tableStyle}>
                    <thead>
                    <tr>
                        <th style={thStyle}>Feature Name</th>
                        <th style={{...thStyle, textAlign: 'center', width: '64px'}}>Support</th>
                        <th style={{...thStyle, textAlign: 'center', width: '54px'}}>Active</th>
                    </tr>
                    </thead>
                    <tbody>
                    {(() => {
                        const allKnownFeatures = [
                            "core-features-and-limits", "depth-clip-control", "depth32float-stencil8",
                            "texture-compression-bc", "texture-compression-bc-sliced-3d", "texture-compression-etc2",
                            "texture-compression-astc", "texture-compression-astc-sliced-3d", "timestamp-query",
                            "indirect-first-instance", "shader-f16", "rg11b10ufloat-renderable",
                            "bgra8unorm-storage", "float32-filterable", "float32-blendable", "clip-distances",
                            "dual-source-blending", "subgroups", "texture-formats-tier1", "texture-formats-tier2",
                            "primitive-index", "texture-component-swizzle"
                        ];

                        const allSupportedKeys = Object.keys(detector.supportedFeatures);
                        const extraFeatures = allSupportedKeys.filter(f => !allKnownFeatures.includes(f));
                        const finalFeatureList = [...allKnownFeatures, ...extraFeatures.sort()];

                        return finalFeatureList.map(feature => {
                            const supported = !!detector.supportedFeatures[feature];
                            const active = !!detector.activeFeatures[feature];

                            return (
                                <tr key={feature}>
                                    <td style={{
                                        ...tdStyle,
                                        color: supported ? THEME.colors.label : THEME.colors.mutedValue,
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis'
                                    }} title={feature}>{feature}</td>
                                    <td style={{...tdStyle, textAlign: 'center'}}>
                                        <span style={{
                                            ...badgeBaseStyle,
                                            backgroundColor: supported ? THEME.colors.successBg : THEME.colors.dangerBg,
                                            borderColor: supported ? THEME.colors.successBorder : THEME.colors.dangerBorder,
                                            color: supported ? THEME.colors.success : THEME.colors.danger,
                                            opacity: supported ? 1 : 0.7
                                        }}>
                                            {supported ? 'YES' : 'NO'}
                                        </span>
                                    </td>
                                    <td style={{...tdStyle, textAlign: 'center'}}>
                                        {supported ? (
                                            <span style={{
                                                ...badgeBaseStyle,
                                                backgroundColor: active ? THEME.colors.successSolid : 'rgba(255,255,255,0.05)',
                                                borderColor: active ? THEME.colors.successSolidBorder : THEME.colors.border,
                                                color: active ? THEME.colors.successSolidText : THEME.colors.mutedValue,
                                                fontWeight: active ? 700 : 600
                                            }}>
                                                {active ? 'YES' : 'NO'}
                                            </span>
                                        ) : <span style={{color: THEME.colors.mutedValue, fontSize: '10px'}}>-</span>}
                                    </td>
                                </tr>
                            );
                        });
                    })()}
                    </tbody>
                </table>
            </Section>

            <Section
                title="GPU Limits"
                subTitle={
                    <span style={{display: 'inline-flex', alignItems: 'center', gap: '4px'}}>
                        <strong style={{color: THEME.colors.primary, fontWeight: 700}}>{supportedLimitsCount}</strong>
                        <span>limits</span>
                    </span>
                }
                isExpanded={showLimits}
                onToggle={() => setShowLimits(prev => !prev)}
            >
                <table style={tableStyle}>
                    <thead>
                    <tr>
                        <th style={thStyle}>Name</th>
                        <th style={{...thStyle, textAlign: 'right', width: '86px'}}>Max</th>
                        <th style={{...thStyle, textAlign: 'right', width: '86px'}}>Active</th>
                    </tr>
                    </thead>
                    <tbody>
                    {(() => {
                        const sLimits = detector.supportedLimits;
                        const aLimits = detector.activeLimits;
                        if (!sLimits) return <tr><td colSpan={3} style={tdStyle}>Limits not available</td></tr>;

                        const sLimitsRecord = sLimits as unknown as Record<string, unknown>;
                        const aLimitsRecord = aLimits as unknown as Record<string, unknown> | null;
                        const proto = Object.getPrototypeOf(sLimits);
                        const allKeys = Object.getOwnPropertyNames(proto);

                        return allKeys
                            .filter(key => typeof sLimitsRecord[key] === 'number')
                            .sort()
                            .map(key => {
                                const sVal = sLimitsRecord[key] as number;
                                const rawAVal = aLimitsRecord ? aLimitsRecord[key] : null;
                                const aVal = typeof rawAVal === 'number' ? rawAVal : null;
                                const isSize = key.toLowerCase().endsWith('size');

                                const format = (val: number | null) => {
                                    if (val === null) return 'N/A';
                                    const formatted = formatNumber(val, 0);
                                    return isSize ? (
                                        <div style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'flex-end',
                                            lineHeight: 1.25
                                        }}>
                                            <span style={{
                                                fontSize: THEME.fontSize.xs,
                                                color: THEME.colors.mutedValue
                                            }}>{formatted}</span>
                                            <span style={{
                                                fontSize: THEME.fontSize.small,
                                                fontWeight: 600
                                            }}>{formatBytes(val)}</span>
                                        </div>
                                    ) : <span>{formatted}</span>;
                                };

                                const isRestricted = aVal !== null && aVal < sVal;

                                return (
                                    <tr key={key}>
                                        <td style={{
                                            ...tdStyle,
                                            color: THEME.colors.label,
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            paddingRight: '6px'
                                        }} title={key}>{key}</td>
                                        <td style={{
                                            ...tdStyle,
                                            textAlign: 'right',
                                            fontVariantNumeric: 'tabular-nums',
                                            color: isRestricted ? THEME.colors.primary : THEME.colors.value,
                                            fontWeight: isRestricted ? 600 : 400
                                        }}>
                                            {format(sVal)}
                                        </td>
                                        <td style={{
                                            ...tdStyle,
                                            textAlign: 'right',
                                            fontVariantNumeric: 'tabular-nums',
                                            color: isRestricted ? THEME.colors.success : THEME.colors.value,
                                            fontWeight: isRestricted ? 600 : 400
                                        }}>
                                            {format(aVal)}
                                        </td>
                                    </tr>
                                );
                            });
                    })()}
                    </tbody>
                </table>
            </Section>
        </div>
    );
};

// Styles
const containerStyle: React.CSSProperties = {};

const labelStyle: React.CSSProperties = {
    color: THEME.colors.label,
    fontWeight: 600
};

const userAgentStyle: React.CSSProperties = {
    marginTop: THEME.spacing.md,
    fontSize: THEME.fontSize.small
};

const userAgentValueStyle: React.CSSProperties = {
    color: THEME.colors.mutedValue,
    marginTop: THEME.spacing.xs,
    lineHeight: 1.45,
    wordBreak: 'break-all'
};

const tableStyle: React.CSSProperties = {
    width: '100%',
    tableLayout: 'fixed',
    borderCollapse: 'collapse',
    fontFamily: THEME.fontFamily,
    fontSize: '11.5px',
    marginTop: '4px',
};

const thStyle: React.CSSProperties = {
    textAlign: 'left',
    padding: '4px 3px 6px 3px',
    color: THEME.colors.label,
    borderBottom: `1px solid ${THEME.colors.border}`,
    fontWeight: 600,
    textTransform: 'uppercase',
    fontSize: '10px',
    letterSpacing: '0.04em'
};

const tdStyle: React.CSSProperties = {
    padding: '5px 3px',
    borderBottom: `1px solid ${THEME.colors.rowDivider}`,
    verticalAlign: 'middle',
    lineHeight: '1.3',
    fontSize: '11.5px'
};

const badgeBaseStyle: React.CSSProperties = {
    height: '18px',
    minWidth: '34px',
    padding: '0 6px',
    borderRadius: THEME.radius.pill,
    border: '1px solid transparent',
    fontFamily: THEME.monoFontFamily,
    fontSize: THEME.fontSize.xs,
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: THEME.letterSpacing.wide,
    textTransform: 'uppercase',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box'
};

const placeholderStyle: React.CSSProperties = {
    padding: '20px',
    textAlign: 'center',
    color: THEME.colors.mutedValue,
    fontSize: THEME.fontSize.content,
    fontStyle: 'italic'
};

export default RedGPUContextView;
