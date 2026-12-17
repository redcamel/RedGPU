import * as RedGPU from "../../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] ShaderMaterial - 툰 셰이딩 예제
 * [EN] ShaderMaterial - Toon Shading Example
 *
 * [KO] ShaderMaterial의 fragmentBody로 단계별 셀 음영과 림 라이트를 구현하고 유니폼을 실시간 제어합니다.
 * [EN] Implements stepped cel shading and rim lighting with ShaderMaterial fragmentBody and live uniform controls.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 6;
        controller.tilt = -15;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#181c28');

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 단계별 툰 셰이딩과 프레넬 림 라이트를 적용한 ShaderMaterial 생성
        // [EN] Create a ShaderMaterial with stepped toon shading and Fresnel rim lighting
        const uBaseColor = new RedGPU.Color.ColorRGBA(56, 148, 245, 1);
        const uShadowColor = new RedGPU.Color.ColorRGBA(23, 36, 71, 1);
        const uRimColor = new RedGPU.Color.ColorRGBA(166, 235, 255, 1);
        const material = new RedGPU.Material.ShaderMaterial(redGPUContext, {
            label: 'ToonShading',
            uniforms: {
                uBaseColor,
                uShadowColor,
                uRimColor,
                uLightDir: [0.6, 0.8, 0.5],
                uSteps: 4.0,
                uRimPower: 3.0,
                uRimStrength: 0.75,
            },
            fragmentBody: `
                let N = normalize(inputData.vertexNormal);
                let L = normalize(uniforms.uLightDir);
                let V = normalize(systemUniforms.camera.cameraPosition - inputData.vertexPosition);

                let nDotL = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
                let steps = max(uniforms.uSteps, 2.0);
                let banded = floor(nDotL * steps) / (steps - 1.0);
                let litColor = mix(uniforms.uShadowColor.rgb, uniforms.uBaseColor.rgb, clamp(banded, 0.0, 1.0));

                let rim = pow(1.0 - max(dot(N, V), 0.0), uniforms.uRimPower) * uniforms.uRimStrength;
                let finalColor = litColor + uniforms.uRimColor.rgb * rim;
                return vec4<f32>(finalColor, 1.0);
            `,
        });

        const geometry = new RedGPU.Primitive.TorusKnot(redGPUContext, 1.2, 0.4, 128, 32);
        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        scene.addChild(mesh);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            mesh.rotationY = time * 0.025;
        });

        renderTestPane(redGPUContext, material, {uBaseColor, uShadowColor, uRimColor});
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, material, colors) => {
    const config = {
        uSteps: 4.0,
        uRimPower: 3.0,
        uRimStrength: 0.75,
        uBaseColor: colors.uBaseColor.hex,
        uShadowColor: colors.uShadowColor.hex,
        uRimColor: colors.uRimColor.hex,
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'ShaderMaterial', expanded: true});
            folder.addBinding(config, 'uSteps', {min: 2, max: 8, step: 1}).on('change', (ev) => {
                material.setUniform('uSteps', ev.value);
            });
            folder.addBinding(config, 'uRimPower', {min: 1, max: 8, step: 0.1}).on('change', (ev) => {
                material.setUniform('uRimPower', ev.value);
            });
            folder.addBinding(config, 'uRimStrength', {min: 0, max: 2, step: 0.05}).on('change', (ev) => {
                material.setUniform('uRimStrength', ev.value);
            });
            folder.addBinding(config, 'uBaseColor').on('change', (ev) => {
                colors.uBaseColor.setColorByHEX(ev.value);
                material.setUniform('uBaseColor', colors.uBaseColor);
            });
            folder.addBinding(config, 'uShadowColor').on('change', (ev) => {
                colors.uShadowColor.setColorByHEX(ev.value);
                material.setUniform('uShadowColor', colors.uShadowColor);
            });
            folder.addBinding(config, 'uRimColor').on('change', (ev) => {
                colors.uRimColor.setColorByHEX(ev.value);
                material.setUniform('uRimColor', colors.uRimColor);
            });
        }
    });
};
