import * as RedGPU from "../../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] ShaderMaterial - 홀로그램 예제
 * [EN] ShaderMaterial - Hologram Example
 *
 * [KO] 반투명 ShaderMaterial로 프레넬 외곽 발광과 애니메이션 스캔라인 홀로그램 효과를 구현합니다.
 * [EN] Creates a transparent hologram effect with Fresnel rim glow and animated scanlines using ShaderMaterial.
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
        scene.backgroundColor.setColorByHEX('#080d16');

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 프레넬과 스캔라인을 결합한 반투명 홀로그램 ShaderMaterial 생성
        // [EN] Create a transparent hologram ShaderMaterial combining Fresnel and scanlines
        const uColor = new RedGPU.Color.ColorRGBA(20, 235, 255, 1);
        const material = new RedGPU.Material.ShaderMaterial(redGPUContext, {
            label: 'Hologram',
            transparent: true,
            uniforms: {
                uTime: 0.0,
                uColor,
                uScanlineDensity: 28.0,
                uScanlineSpeed: 2.5,
                uFresnelPower: 2.4,
            },
            fragmentBody: `
                let N = normalize(inputData.vertexNormal);
                let V = normalize(systemUniforms.camera.cameraPosition - inputData.vertexPosition);

                let fresnel = pow(1.0 - abs(dot(N, V)), uniforms.uFresnelPower);
                let scanline = sin(inputData.vertexPosition.y * uniforms.uScanlineDensity - uniforms.uTime * uniforms.uScanlineSpeed) * 0.5 + 0.5;
                let stripe = mix(0.35, 1.0, smoothstep(0.25, 0.85, scanline));
                let pulse = 0.85 + 0.15 * sin(uniforms.uTime * 3.0);

                let intensity = (0.25 + fresnel * 1.4) * stripe * pulse;
                let alpha = clamp(intensity * 0.85, 0.12, 0.95);
                return vec4<f32>(uniforms.uColor.rgb * intensity, alpha);
            `,
        });

        const geometry = new RedGPU.Primitive.TorusKnot(redGPUContext, 1.15, 0.38, 128, 32);
        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
        scene.addChild(mesh);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            material.setUniform('uTime', time * 0.001);
            mesh.rotationY = time * 0.02;
        });

        renderTestPane(redGPUContext, material, uColor);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, material, uColor) => {
    const config = {
        uScanlineDensity: 28.0,
        uScanlineSpeed: 2.5,
        uFresnelPower: 2.4,
        uColor: uColor.hex,
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'ShaderMaterial', expanded: true});
            folder.addBinding(material, 'opacity', {min: 0, max: 1, step: 0.01});
            folder.addBinding(config, 'uScanlineDensity', {min: 4, max: 64, step: 1}).on('change', (ev) => {
                material.setUniform('uScanlineDensity', ev.value);
            });
            folder.addBinding(config, 'uScanlineSpeed', {min: 0, max: 10, step: 0.1}).on('change', (ev) => {
                material.setUniform('uScanlineSpeed', ev.value);
            });
            folder.addBinding(config, 'uFresnelPower', {min: 0.5, max: 6, step: 0.1}).on('change', (ev) => {
                material.setUniform('uFresnelPower', ev.value);
            });
            folder.addBinding(config, 'uColor').on('change', (ev) => {
                uColor.setColorByHEX(ev.value);
                material.setUniform('uColor', uColor);
            });
        }
    });
};
