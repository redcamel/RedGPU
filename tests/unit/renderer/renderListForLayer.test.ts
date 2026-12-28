import {describe, expect, it, vi} from 'vitest';
import renderListForLayer from '../../../src/renderer/renderLayers/core/renderListForLayer';

describe('Renderer.renderListForLayer', () => {
    // 파이프라인이 초기화된 객체의 _material이 런타임에 null로 해제되어도 크래시 없이 드로우를 건너뛰는지 검증
    it('safely skips draw calls when target.material is cleared to null', () => {
        const setPipeline = vi.fn();
        const renderViewStateData: any = {
            currentRenderPassEncoder: {
                setBindGroup: vi.fn(),
                setPipeline,
            },
            view: {
                systemUniform_Vertex_UniformBindGroup: {},
            },
            renderResults: {
                num3DObjects: 0,
                num3DGroups: 0,
                numDrawCalls: 0,
                numTriangles: 0,
                numPoints: 0,
            },
        };

        const targetWithNullMaterial = {
            passFrustumCulling: true,
            geometry: {vertexBuffer: {gpuBuffer: {} as GPUBuffer, vertexCount: 3, triangleCount: 1}},
            material: null,
            gpuRenderInfo: {
                pipeline: {} as GPURenderPipeline,
                vertexUniformBindGroup: {} as GPUBindGroup,
            },
        };

        expect(() => renderListForLayer([targetWithNullMaterial], renderViewStateData)).not.toThrow();
        expect(setPipeline).not.toHaveBeenCalled();
        expect(renderViewStateData.renderResults.numDrawCalls).toBe(0);
    });
});
