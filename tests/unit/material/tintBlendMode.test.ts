import {describe, expect, it} from 'vitest';
import TINT_BLEND_MODE, {TINT_BLEND_MODE_NAMES} from '../../../src/material/TINT_BLEND_MODE';

describe('Phase 20: TINT_BLEND_MODE constants & reverse lookup table', () => {
    it('registers all 23 TINT_BLEND_MODE entries with contiguous numeric IDs 0..22', () => {
        const entries = Object.entries(TINT_BLEND_MODE);
        expect(entries.length).toBe(23);

        const values = entries.map(([, v]) => v).sort((a, b) => a - b);
        for (let i = 0; i < 23; i++) {
            expect(values[i]).toBe(i);
        }
    });

    it('provides an immutable O(1) reverse lookup table TINT_BLEND_MODE_NAMES', () => {
        expect(Object.isFrozen(TINT_BLEND_MODE_NAMES)).toBe(true);

        for (const [key, value] of Object.entries(TINT_BLEND_MODE)) {
            expect(TINT_BLEND_MODE_NAMES[value]).toBe(key);
        }
        expect(TINT_BLEND_MODE_NAMES[9999]).toBeUndefined();
    });
});
