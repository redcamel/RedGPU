import * as RedGPU from "../../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] ShaderMaterial - 디졸브 예제
 * [EN] ShaderMaterial - Dissolve Example
 *
 * [KO] SimplexTexture 노이즈 텍스처를 ShaderMaterial에 바인딩해 발광 경계선이 있는 디졸브 효과를 구현합니다.
 * [EN] Binds a SimplexTexture noise map to ShaderMaterial for a dissolve effect with a glowing ember edge.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 5.5;
        controller.tilt = -12;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#141218');

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 노이즈 텍스처 바인딩과 discard 기반 발광 디졸브 ShaderMaterial 생성
        // [EN] Create a dissolve ShaderMaterial with noise texture binding and glowing discard edge
        const noiseTexture = new RedGPU.Resource.SimplexTexture(redGPUContext, 512, 512);
        noiseTexture.frequency = 4.0;
        noiseTexture.octaves = 3;

        const repeatSampler = new RedGPU.Resource.Sampler(redGPUContext, {
            addressModeU: RedGPU.GPU_ADDRESS_MODE.REPEAT,
            addressModeV: RedGPU.GPU_ADDRESS_MODE.REPEAT,
        });

        const uBaseColor = new RedGPU.Color.ColorRGBA(71, 87, 117, 1);
        const uEdgeColor = new RedGPU.Color.ColorRGBA(255, 107, 15, 1);
        const material = new RedGPU.Material.ShaderMaterial(redGPUContext, {
            label: 'Dissolve',
            uniforms: {
                uThreshold: 0.42,
                uEdgeWidth: 0.08,
                uBaseColor,
                uEdgeColor,
                uLightDir: [0.5, 0.8, 0.6],
            },
            textures: {
                uNoise: noiseTexture,
            },
            samplers: {
                uNoiseSampler: repeatSampler,
            },
            fragmentBody: `
                let n = textureSample(uNoise, uNoiseSampler, inputData.uv * 1.5).r;
                if (n < uniforms.uThreshold) {
                    discard;
                }

                let N = normalize(inputData.vertexNormal);
                let L = normalize(uniforms.uLightDir);
                let diffuse = 0.25 + 0.75 * max(dot(N, L), 0.0);
                let surfaceColor = uniforms.uBaseColor.rgb * diffuse;

                let edgeFactor = 1.0 - smoothstep(uniforms.uThreshold, uniforms.uThreshold + uniforms.uEdgeWidth, n);
                let finalColor = mix(surfaceColor, uniforms.uEdgeColor.rgb * 2.4, edgeFactor);
                return vec4<f32>(finalColor, 1.0);
            `,
        });

        const geometry = new RedGPU.Primitive.Sphere(redGPUContext, 1.5, 64, 64);
        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
        scene.addChild(mesh);

        const state = {
            autoAnimate: true,
            uThreshold: 0.42,
            refreshThresholdUI: null,
        };

        let startTime = -1;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (startTime < 0) startTime = time;
            const elapsed = (time - startTime) * 0.001;
            mesh.rotationY = time * 0.02;
            if (state.autoAnimate) {
                state.uThreshold = Math.sin(elapsed * 0.9 - 1.2) * 0.38 + 0.48;
                material.setUniform('uThreshold', state.uThreshold);
                state.refreshThresholdUI?.();
            }
        });

        renderTestPane(redGPUContext, material, state, {uBaseColor, uEdgeColor});
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, material, state, colors) => {
    const config = {
        uEdgeWidth: 0.08,
        uBaseColor: colors.uBaseColor.hex,
        uEdgeColor: colors.uEdgeColor.hex,
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'ShaderMaterial', expanded: true});
            const thresholdBinding = folder.addBinding(state, 'uThreshold', {min: 0, max: 1, step: 0.01});
            thresholdBinding.disabled = state.autoAnimate;
            thresholdBinding.on('change', (ev) => {
                if (!state.autoAnimate) {
                    material.setUniform('uThreshold', ev.value);
                }
            });
            state.refreshThresholdUI = () => thresholdBinding.refresh();

            folder.addBinding(state, 'autoAnimate').on('change', (ev) => {
                thresholdBinding.disabled = ev.value;
                if (!ev.value) {
                    thresholdBinding.refresh();
                    material.setUniform('uThreshold', state.uThreshold);
                }
            });

            folder.addBinding(config, 'uEdgeWidth', {min: 0.01, max: 0.25, step: 0.01}).on('change', (ev) => {
                material.setUniform('uEdgeWidth', ev.value);
            });
            folder.addBinding(config, 'uBaseColor').on('change', (ev) => {
                colors.uBaseColor.setColorByHEX(ev.value);
                material.setUniform('uBaseColor', colors.uBaseColor);
            });
            folder.addBinding(config, 'uEdgeColor').on('change', (ev) => {
                colors.uEdgeColor.setColorByHEX(ev.value);
                material.setUniform('uEdgeColor', colors.uEdgeColor);
            });
        }
    });
};
