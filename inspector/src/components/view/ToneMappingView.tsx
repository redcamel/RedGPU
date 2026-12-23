import StatItem from "../common/StatItem";
import {THEME} from "../common/Theme";
import type View3D from "@redgpu/src/display/view/View3D";

/**
 * [KO] 특정 뷰의 톤 매핑 설정을 표시하는 컴포넌트입니다.
 * [EN] Component that displays tone mapping settings for a specific view.
 */
const ToneMappingView = ({view, showLabel = true}: { view: View3D, showLabel?: boolean }) => {
    const {toneMappingManager} = view;
    if (!toneMappingManager) return null;

    return (
        <>
            {showLabel && (
                <div style={{
                    fontSize: THEME.fontSize.xs,
                    color: THEME.colors.mutedValue,
                    fontWeight: 600,
                    letterSpacing: THEME.letterSpacing.wide,
                    marginBottom: THEME.spacing.xs,
                    marginTop: THEME.spacing.xs
                }}>
                    TONE MAPPING
                </div>
            )}
            <StatItem label="Mode" value={toneMappingManager.mode}/>
            <StatItem label="Contrast" value={toneMappingManager.contrast.toFixed(2)}/>
            <StatItem label="Brightness" value={toneMappingManager.brightness.toFixed(2)}/>
        </>
    );
};

export default ToneMappingView;
