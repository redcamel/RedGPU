import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Material.ShaderMaterial WebGPU Runtime', () => {
    let harness: SharedWebGPUHarness;

    test.beforeAll(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(() => {
        harness.assertNoErrors();
    });

    test.afterAll(async () => {
        await harness.dispose();
    });

    test('renders fragmentBody with Zero-GC setUniform updates and TAA ON without WebGPU errors', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const prevTAA = ctx.antialiasingManager.useTAA;
            ctx.antialiasingManager.useTAA = true;

            const scene = new RedGPU.Display.Scene();
            const camera = new RedGPU.Camera.PerspectiveCamera();
            camera.z = 4;
            const view = new RedGPU.Display.View3D(ctx, scene, camera);
            ctx.addView(view);

            const matA = new RedGPU.Material.ShaderMaterial(ctx, {
                label: 'SimpleWave',
                uniforms: {
                    uTime: 0,
                    uColor: [0.1, 0.85, 1.0, 1.0],
                },
                fragmentBody: `
                    let wave = sin(inputData.uv.y * 12.0 + uniforms.uTime * 4.0) * 0.5 + 0.5;
                    return vec4<f32>(uniforms.uColor.rgb * (0.4 + 0.6 * wave), 1.0);
                `,
            });

            const matB = new RedGPU.Material.ShaderMaterial(ctx, {
                label: 'SimpleWave', // intentionally same label, different WGSL to verify content-hash isolation
                uniforms: {
                    uTint: [1.0, 0.3, 0.2, 1.0],
                },
                fragmentBody: `
                    return uniforms.uTint;
                `,
            });

            const meshA = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Sphere(ctx), matA);
            meshA.x = -1.2;
            const meshB = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Box(ctx), matB);
            meshB.x = 1.2;
            scene.addChild(meshA);
            scene.addChild(meshB);

            const renderer = new RedGPU.Renderer();
            for (let f = 0; f < 4; f++) {
                matA.setUniform('uTime', f * 0.25);
                matB.setUniform('uTint', [1.0, 0.3 + f * 0.1, 0.2, 1.0]);
                renderer.renderFrame(ctx, f * 16.6);
            }
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            const moduleNameA = matA.MODULE_NAME;
            const moduleNameB = matB.MODULE_NAME;
            const lastTime = matA.getUniform('uTime');
            const hasPollutedProp = Object.prototype.hasOwnProperty.call(matA, 'uTime');
            matA.opacity = 0.5;
            const opacityAfter = matA.opacity;

            ctx.removeView(view);
            meshA.destroy();
            meshB.destroy();
            scene.destroy();
            ctx.antialiasingManager.useTAA = prevTAA;

            return {
                moduleNameA,
                moduleNameB,
                distinctModules: moduleNameA !== moduleNameB,
                lastTime,
                hasPollutedProp,
                opacityAfter,
            };
        });

        expect(res.distinctModules).toBe(true);
        expect(res.moduleNameA).toMatch(/^SHADER_MATERIAL_/);
        expect(res.lastTime).toBeCloseTo(0.75, 5);
        expect(res.hasPollutedProp).toBe(false);
        expect(res.opacityAfter).toBeCloseTo(0.5, 5);
    });

    test('renders fragmentBody with texture binding and runtime setTexture swap', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const scene = new RedGPU.Display.Scene();
            const camera = new RedGPU.Camera.PerspectiveCamera();
            camera.z = 3.5;
            const view = new RedGPU.Display.View3D(ctx, scene, camera);
            ctx.addView(view);

            const noiseA = new RedGPU.Resource.SimplexTexture(ctx, 64, 64);
            const noiseB = new RedGPU.Resource.SimplexTexture(ctx, 64, 64);

            const mat = new RedGPU.Material.ShaderMaterial(ctx, {
                label: 'DissolveTest',
                uniforms: {
                    uThreshold: 0.4,
                    uEdgeColor: [1.0, 0.45, 0.05, 1.0],
                },
                textures: {
                    uNoise: noiseA,
                },
                fragmentBody: `
                    let n = textureSample(uNoise, uNoiseSampler, inputData.uv).r;
                    if (n < uniforms.uThreshold) { discard; }
                    let edge = smoothstep(uniforms.uThreshold, uniforms.uThreshold + 0.08, n);
                    let col = mix(uniforms.uEdgeColor.rgb * 2.0, vec3<f32>(0.2, 0.25, 0.35), edge);
                    return vec4<f32>(col, 1.0);
                `,
            });

            const mesh = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Sphere(ctx), mat);
            scene.addChild(mesh);

            const renderer = new RedGPU.Renderer();
            renderer.renderFrame(ctx, 0);
            mat.setTexture('uNoise', noiseB);
            mat.setUniform('uThreshold', 0.55);
            renderer.renderFrame(ctx, 16.6);
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            const boundTexMatches = mat.getTexture('uNoise') === noiseB;

            ctx.removeView(view);
            mesh.destroy();
            noiseA.destroy();
            noiseB.destroy();
            scene.destroy();

            return {boundTexMatches};
        });

        expect(res.boundTexMatches).toBe(true);
    });

    test('renders full custom fragmentShader mode with transparent blending without WebGPU errors', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const scene = new RedGPU.Display.Scene();
            const camera = new RedGPU.Camera.PerspectiveCamera();
            camera.z = 3.5;
            const view = new RedGPU.Display.View3D(ctx, scene, camera);
            ctx.addView(view);

            const mat = new RedGPU.Material.ShaderMaterial(ctx, {
                label: 'CustomFragmentShaderTest',
                transparent: true,
                fragmentShader: `
                    #redgpu_include SYSTEM_UNIFORM;
                    #redgpu_include entryPoint.mesh.entryPointPickingFragment;
                    #redgpu_include systemStruct.OutputFragment;
                    #redgpu_include math.getMotionVector;

                    struct Uniforms {
                        uTint: vec4<f32>,
                        opacity: f32,
                    };

                    struct InputData {
                        @builtin(position) position: vec4<f32>,
                        @location(0) vertexPosition: vec3<f32>,
                        @location(1) vertexNormal: vec3<f32>,
                        @location(2) uv: vec2<f32>,
                        @location(7) currentClipPos: vec4<f32>,
                        @location(8) prevClipPos: vec4<f32>,
                        @location(11) combinedOpacity: f32,
                        @location(15) @interpolate(flat) pickingId: vec4<f32>,
                    };

                    @group(2) @binding(0) var<uniform> uniforms: Uniforms;

                    @fragment
                    fn main(inputData: InputData) -> OutputFragment {
                        var output: OutputFragment;
                        let nDotV = abs(dot(normalize(inputData.vertexNormal), vec3<f32>(0.0, 0.0, 1.0)));
                        let fresnel = pow(1.0 - nDotV, 2.0);
                        output.color = vec4<f32>(uniforms.uTint.rgb * fresnel, fresnel * uniforms.opacity * inputData.combinedOpacity);
                        output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
                        return output;
                    }
                `,
                uniforms: {
                    uTint: [0.1, 0.9, 1.0, 1.0],
                },
            });

            const mesh = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Sphere(ctx), mat);
            scene.addChild(mesh);

            const renderer = new RedGPU.Renderer();
            renderer.renderFrame(ctx, 0);
            mat.setUniform('uTint', [0.3, 1.0, 0.8, 1.0]);
            renderer.renderFrame(ctx, 16.6);
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            const isTransparent = mat.transparent;

            ctx.removeView(view);
            mesh.destroy();
            scene.destroy();

            return {isTransparent};
        });

        expect(res.isTransparent).toBe(true);
    });

    test('isolates UniformBuffer across identical-source instances and guards calls after destroy', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const opts = {
                label: 'SharedShader',
                uniforms: {uVal: 1.0},
                fragmentBody: `return vec4<f32>(uniforms.uVal, 0.2, 0.4, 1.0);`,
            };
            const mat1 = new RedGPU.Material.ShaderMaterial(ctx, opts);
            const mat2 = new RedGPU.Material.ShaderMaterial(ctx, opts);

            const sameModule = mat1.MODULE_NAME === mat2.MODULE_NAME;
            const distinctUniformBuffers =
                mat1.gpuRenderInfo.fragmentUniformBuffer !== mat2.gpuRenderInfo.fragmentUniformBuffer;

            mat1.setUniform('uVal', 0.25);
            mat2.setUniform('uVal', 0.9);
            const val1 = mat1.getUniform('uVal');
            const val2 = mat2.getUniform('uVal');

            mat1.destroy();
            mat1.destroy(); // double-destroy safety
            mat1.setUniform('uVal', 0.5);
            mat1.setTexture('uTex', null);
            mat1.setSampler('uSampler', null);
            mat2.destroy();

            return {sameModule, distinctUniformBuffers, val1, val2};
        });

        expect(res.sameModule).toBe(true);
        expect(res.distinctUniformBuffers).toBe(true);
        expect(res.val1).toBeCloseTo(0.25, 5);
        expect(res.val2).toBeCloseTo(0.9, 5);
    });
});
