import React, {memo, useMemo, useState} from 'react';
import StatItem from "./StatItem";
import StatBoolItem from "./StatBoolItem";
import {formatNumber} from "../../utils/format";
import {COMMON_STYLES, THEME} from "./Theme";
import ToggleButton from "./ToggleButton";
import {useInspectorStore} from "../../store";

const PROPERTY_BLACK_LIST = new Set([
    'constructor', 'prototype', 'length', 'name', 'view', 'redGPUContext',
    'passList', 'passListLength', 'passIndex', 'videoMemorySize', 'outputTextureView',
    'shaderInfo', 'storageInfo', 'uniformsInfo', 'systemUniformsInfo', 'uniformBuffer'
]);

/**
 * [KO] 객체의 공개 프로퍼티를 재귀적으로 표시하는 컴포넌트입니다.
 */
const PropertyInspector = memo(({target, depth = 0}: { target: unknown, depth?: number }) => {
    // [KO] 매 프레임 업데이트를 강제하기 위해 lastUpdateTime 구독
    useInspectorStore(state => state.lastUpdateTime);

    const inspectableTarget =
        depth <= 3 && target !== null && typeof target === 'object'
            ? (target as Record<string, unknown>)
            : null;

    // 1. 프로토타입 체인을 포함하여 검사 가능한 모든 키 수집 및 필터링 (React Rules of Hooks 준수: 조건부 return 상단)
    const filteredKeys = useMemo(() => {
        if (!inspectableTarget) return [];
        const allKeys = new Set<string>();

        // 객체 자체의 프로퍼티
        Object.getOwnPropertyNames(inspectableTarget).forEach(k => allKeys.add(k));

        // 프로토타입 체인의 프로퍼티 (Getter 등)
        let proto = Object.getPrototypeOf(inspectableTarget);
        while (proto && proto !== Object.prototype) {
            Object.getOwnPropertyNames(proto).forEach(k => {
                const descriptor = Object.getOwnPropertyDescriptor(proto, k);
                if (descriptor && (descriptor.get || typeof descriptor.value !== 'function')) {
                    allKeys.add(k);
                }
            });
            proto = Object.getPrototypeOf(proto);
        }

        return Array.from(allKeys).filter(key => {
            if (key.startsWith('#') || key.startsWith('_')) return false;
            if (PROPERTY_BLACK_LIST.has(key)) return false;
            try {
                if (typeof inspectableTarget[key] === 'function') return false;
            } catch {
                return false;
            }
            return true;
        }).sort();
    }, [inspectableTarget]);

    if (!inspectableTarget) return null;

    if (filteredKeys.length === 0) {
        return <div style={{fontSize: THEME.fontSize.small, color: THEME.colors.mutedValue, padding: '4px 8px'}}>No
            inspectable properties.</div>;
    }

    return (
        <div style={{paddingLeft: depth > 0 ? '12px' : '0'}}>
            {filteredKeys.map(key => {
                let value: unknown;
                try {
                    value = inspectableTarget[key];
                } catch {
                    return null;
                }

                const type = typeof value;

                if (value === null || value === undefined) {
                    return <StatItem key={key} label={key} value="null"/>;
                }

                if (type === 'number') {
                    return <StatItem key={key} label={key} value={formatNumber(value as number)}/>;
                }

                if (type === 'boolean') {
                    return <StatBoolItem key={key} label={key} value={value as boolean}/>;
                }

                if (type === 'string') {
                    return <StatItem key={key} label={key} value={value as string}/>;
                }

                if (Array.isArray(value)) {
                    if (value.length > 0 && typeof value[0] !== 'object') {
                        return <StatItem key={key} label={key}
                                         value={`[${value.map(v => typeof v === 'number' ? formatNumber(v) : String(v)).join(', ')}]`}/>;
                    }
                    return <CollapsibleObject key={key} label={key} value={value} depth={depth} typeLabel="Array"/>;
                }

                if (type === 'object') {
                    return <CollapsibleObject key={key} label={key} value={value} depth={depth} typeLabel="Object"/>;
                }

                return null;
            })}
        </div>
    );
});

/**
 * [KO] 하위 객체나 배열을 접고 펼칠 수 있는 컴포넌트입니다.
 * [EN] Component that can expand and collapse sub-objects or arrays.
 */
const CollapsibleObject = ({label, value, depth, typeLabel}: {
    label: string,
    value: unknown,
    depth: number,
    typeLabel: string
}) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const countLabel = typeLabel === 'Array' && Array.isArray(value) ? `Array(${value.length})` : 'object';

    return (
        <div style={{marginBottom: '4px'}}>
            <div
                onClick={() => setIsExpanded(!isExpanded)}
                style={headerStyle}
            >
                <ToggleButton isExpanded={isExpanded} style={{marginRight: '6px'}}/>
                <span style={COMMON_STYLES.label}>{label}</span>
                <span style={typeHintStyle}>({countLabel})</span>
            </div>
            {isExpanded && (
                <div style={contentWrapperStyle}>
                    <PropertyInspector target={value} depth={depth + 1}/>
                </div>
            )}
        </div>
    );
};

// Styles
const headerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: THEME.spacing.sm,
    cursor: 'pointer',
    fontSize: THEME.fontSize.content,
    padding: '4px 0',
    userSelect: 'none'
};

const typeHintStyle: React.CSSProperties = {
    color: THEME.colors.mutedValue,
    fontSize: THEME.fontSize.xs,
    fontStyle: 'italic'
};

const contentWrapperStyle: React.CSSProperties = {
    borderLeft: `1px solid ${THEME.colors.border}`,
    marginLeft: '6px',
    marginTop: '2px'
};

export default PropertyInspector;
