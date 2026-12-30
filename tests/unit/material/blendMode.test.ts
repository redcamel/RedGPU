import {describe, expect, it} from 'vitest';
import BLEND_MODE, {
    BLEND_MODE_NAMES,
    getHardwareBlendState,
    isProgrammableBlendMode
} from '../../../src/material/BLEND_MODE';
import {mixInMesh2D} from '../../../src/display/mesh/core/mixInMesh2D';
import GPU_BLEND_FACTOR from '../../../src/gpuConst/GPU_BLEND_FACTOR';
import GPU_BLEND_OPERATION from '../../../src/gpuConst/GPU_BLEND_OPERATION';

class MockBaseMesh {
    rotationZ = 0;
    dirtyPipeline = false;
    material: {
        blendColorState: { operation: string; srcFactor: string; dstFactor: string };
        blendAlphaState: { operation: string; srcFactor: string; dstFactor: string };
    };

    constructor(material: MockBaseMesh['material']) {
        this.material = material;
    }

    setScale() {
    }

    setPosition() {
    }

    copy(_source: this, _recursive?: boolean): this {
        return this;
    }
}

const MockMesh2D = mixInMesh2D(MockBaseMesh);

describe('Phase 18-1: BLEND_MODE ownership isolation & hardware blend table', () => {
    it('isolates blendMode per 2D instance without mutating shared material blendColorState/blendAlphaState', () => {
        const sharedMaterial = {
            blendColorState: {
                operation: GPU_BLEND_OPERATION.ADD,
                srcFactor: GPU_BLEND_FACTOR.SRC_ALPHA,
                dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA,
            },
            blendAlphaState: {
                operation: GPU_BLEND_OPERATION.ADD,
                srcFactor: GPU_BLEND_FACTOR.ONE,
                dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA,
            },
        };

        const spriteA = new MockMesh2D(sharedMaterial);
        const spriteB = new MockMesh2D(sharedMaterial);

        spriteA.dirtyPipeline = false;
        spriteB.dirtyPipeline = false;

        spriteA.blendMode = BLEND_MODE.MULTIPLY;

        expect(spriteA.blendMode).toBe('MULTIPLY');
        expect(spriteA.blendModeValue).toBe(BLEND_MODE.MULTIPLY);
        expect(spriteA.dirtyPipeline).toBe(true);

        // Shared material & sibling spriteB must remain completely untouched
        expect(spriteB.blendMode).toBe('NORMAL');
        expect(spriteB.blendModeValue).toBe(BLEND_MODE.NORMAL);
        expect(spriteB.dirtyPipeline).toBe(false);
        expect(sharedMaterial.blendColorState.srcFactor).toBe(GPU_BLEND_FACTOR.SRC_ALPHA);
        expect(sharedMaterial.blendColorState.dstFactor).toBe(GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA);
    });

    it('returns immutable hardware GPUBlendState for all registered BLEND_MODE entries', () => {
        for (const key of Object.keys(BLEND_MODE) as (keyof typeof BLEND_MODE)[]) {
            const val = BLEND_MODE[key];
            expect(BLEND_MODE_NAMES[val]).toBe(key);
            const state = getHardwareBlendState(val);
            expect(state.color).toBeDefined();
            expect(state.alpha).toBeDefined();
            expect(state.alpha?.srcFactor).toBe(GPU_BLEND_FACTOR.ONE);
            expect(state.alpha?.dstFactor).toBe(GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA);
        }

        // Fallback to NORMAL for unknown mode
        expect(getHardwareBlendState(9999)).toBe(getHardwareBlendState(BLEND_MODE.NORMAL));
    });

    it('registers all 18 BLEND_MODE entries and routes 15 programmable W3C modes vs 3 hardware fast-path modes', () => {
        expect(Object.keys(BLEND_MODE).length).toBe(18);
        expect(isProgrammableBlendMode(BLEND_MODE.NORMAL)).toBe(false);
        expect(isProgrammableBlendMode(BLEND_MODE.LINEAR_DODGE)).toBe(false);
        expect(isProgrammableBlendMode(BLEND_MODE.SUBTRACT)).toBe(false);

        expect(isProgrammableBlendMode(BLEND_MODE.HUE)).toBe(true);
        expect(isProgrammableBlendMode(BLEND_MODE.SATURATION)).toBe(true);
        expect(isProgrammableBlendMode(BLEND_MODE.COLOR)).toBe(true);
        expect(isProgrammableBlendMode(BLEND_MODE.LUMINOSITY)).toBe(true);
        expect(isProgrammableBlendMode(9999)).toBe(false);
    });
});
