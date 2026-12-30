import type Scene from '@redgpu/src/display/scene/Scene';
import formatBytes from '@redgpu/src/utils/formatBytes';
import Section from '../common/Section';
import StatItem from '../common/StatItem';
import StatBoolItem from '../common/StatBoolItem';
import {THEME} from '../common/Theme';
import {formatNumber} from '../../utils/format';

/**
 * [KO] Scene의 LightManager 및 DirectionalShadowManager 현황을 요약 표시하는 컴포넌트입니다.
 * [EN] Component summarizing Scene LightManager and DirectionalShadowManager telemetry.
 */
const SceneLightShadowView = ({scene}: { scene: Scene }) => {
    const lightManager = scene.lightManager;
    const shadowManager = scene.shadowManager?.directionalShadowManager;

    const dirCount = lightManager ? lightManager.directionalLightCount : 0;
    const dirLimit = lightManager ? lightManager.limitDirectionalLightCount : 0;
    const pointCount = lightManager ? lightManager.pointLightCount : 0;
    const spotCount = lightManager ? lightManager.spotLightCount : 0;
    const clusterLimit = lightManager ? lightManager.limitClusterLightCount : 0;
    const ambientLight = lightManager ? lightManager.ambientLight : null;
    const hemisphereLight = lightManager ? lightManager.hemisphereLight : null;
    const totalLights = dirCount + pointCount + spotCount + (ambientLight ? 1 : 0) + (hemisphereLight ? 1 : 0);

    const casterCount = shadowManager ? shadowManager.castingList.length : 0;
    const mapSize = shadowManager ? shadowManager.shadowDepthTextureSize : 0;
    const cascadeCount = shadowManager ? shadowManager.cascadeCount : 0;
    const shadowVram = shadowManager ? shadowManager.videoMemorySize : 0;
    const hasShadowCasters = casterCount > 0;

    return (
        <>
            {lightManager && (
                <Section title="Lights" subTitle={`${totalLights} Active`}>
                    <StatItem
                        label="Directional"
                        value={`${dirCount} / ${dirLimit}`}
                        color={dirCount > 0 ? THEME.colors.primary : THEME.colors.mutedValue}
                    />
                    <StatItem
                        label="Point"
                        value={pointCount}
                        color={pointCount > 0 ? THEME.colors.info : THEME.colors.mutedValue}
                    />
                    <StatItem
                        label="Spot"
                        value={spotCount}
                        color={spotCount > 0 ? THEME.colors.info : THEME.colors.mutedValue}
                    />
                    <StatItem label="Cluster Limit" value={clusterLimit}/>
                    <StatBoolItem
                        label="Ambient Light"
                        value={Boolean(ambientLight)}
                        trueLabel={ambientLight ? `ON (${formatNumber(ambientLight.lux)} lx)` : 'ON'}
                        falseLabel="OFF"
                    />
                    <StatBoolItem
                        label="Hemisphere Light"
                        value={Boolean(hemisphereLight)}
                        trueLabel={hemisphereLight ? `ON (${formatNumber(hemisphereLight.lux)} lx)` : 'ON'}
                        falseLabel="OFF"
                    />
                </Section>
            )}

            {shadowManager && (
                <Section
                    title="Directional Shadow"
                    subTitle={hasShadowCasters ? `${mapSize}×${mapSize} · ${cascadeCount}C` : 'Idle'}
                >
                    <StatItem
                        label="Shadow Casters"
                        value={casterCount}
                        color={hasShadowCasters ? THEME.colors.primary : THEME.colors.mutedValue}
                        isBold={hasShadowCasters}
                    />
                    <StatItem
                        label="Shadow Map Size"
                        value={mapSize > 0 ? `${mapSize} × ${mapSize}` : 'N/A'}
                    />
                    <StatItem label="Cascades" value={cascadeCount}/>
                    <StatItem label="Max Distance" value={formatNumber(shadowManager.maxShadowDistance)}/>
                    <StatItem
                        label="Bias / Strength"
                        value={`${formatNumber(shadowManager.bias, 4)} / ${formatNumber(shadowManager.strength)}`}
                    />
                    <StatItem
                        label="Shadow VRAM"
                        value={formatBytes(shadowVram)}
                        color={shadowVram > 0 ? THEME.colors.primary : THEME.colors.mutedValue}
                    />
                </Section>
            )}
        </>
    );
};

export default SceneLightShadowView;
