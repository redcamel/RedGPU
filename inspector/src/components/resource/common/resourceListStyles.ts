import React from 'react';
import {THEME} from '../../common/Theme';

export const resourceSortBtnStyle: React.CSSProperties = {
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.18)',
    color: '#ddd',
    fontSize: '9px',
    fontFamily: THEME.fontFamily,
    padding: '1px 5px',
    borderRadius: '3px',
    cursor: 'pointer'
};

export const resourceVramWarnBadgeStyle: React.CSSProperties = {
    color: '#000',
    fontSize: '8px',
    fontWeight: 'bold',
    padding: '1px 4px',
    borderRadius: '3px',
    lineHeight: '1.2'
};
