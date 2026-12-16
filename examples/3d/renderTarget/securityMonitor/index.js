import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] RenderTargetTexture - 실시간 CCTV 보안 모니터 예제
 * [EN] RenderTargetTexture - Live CCTV Security Monitor Example
 *
 * [KO] 별도 CCTV 카메라 뷰를 RenderTargetTexture에 오프스크린 렌더링하고 3D 모니터 메쉬 화면에 실시간 송출합니다.
 * [EN] Renders a separate CCTV camera view into a RenderTargetTexture and streams it onto a 3D monitor screen mesh in real time.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.5;
        controller.tilt = -12;
        controller.pan = -18;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#111520');

        const light = new RedGPU.Light.DirectionalLight([-1, -2, -1]);
        scene.lightManager.addDirectionalLight(light);

        const mainView = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        mainView.grid = true;
        redGPUContext.addView(mainView);

        // [KO] CCTV 전용 오프스크린 RenderTargetTexture 및 뷰 등록 (메인 뷰보다 자동 선행 렌더링)
        // [EN] Create offscreen CCTV RenderTargetTexture and view (automatically rendered before the main view)
        const renderTargetTexture = new RedGPU.Resource.RenderTargetTexture(redGPUContext, {
            width: 512,
            height: 384,
            useMipmap: true,
            label: 'CCTVRenderTarget',
        });

        const cctvCamera = new RedGPU.Camera.PerspectiveCamera();
        cctvCamera.fieldOfView = 55;
        cctvCamera.setPosition(-5, 3.5, 5);
        cctvCamera.lookAt(0, 1.0, 0);

        const cctvView = new RedGPU.Display.View3D(redGPUContext, scene, cctvCamera);
        cctvView.renderTarget = renderTargetTexture;
        redGPUContext.addView(cctvView);

        // [KO] CCTV가 감시하는 중앙 3D 오브젝트 구성
        // [EN] Create animated 3D objects observed by the CCTV camera
        const targetKnot = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.TorusKnot(redGPUContext, 0.9, 0.3, 96, 24),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#22d3ee')
        );
        targetKnot.setPosition(-2.2, 1.3, 0.8);
        scene.addChild(targetKnot);

        const patrolCube = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.9, 0.9, 0.9),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#fb7185')
        );
        patrolCube.setPosition(-2.2, 0.8, 2.5);
        scene.addChild(patrolCube);

        // [KO] 3D 보안 모니터 프레임과 RenderTargetTexture 실시간 송출 화면 메쉬
        // [EN] 3D security monitor frame and live screen mesh sampling the RenderTargetTexture
        const monitorGroup = new RedGPU.Display.Group3D(redGPUContext);
        monitorGroup.setPosition(2.0, 1.8, -0.5);
        monitorGroup.rotationY = -22;
        scene.addChild(monitorGroup);

        const monitorBezel = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 4.3, 3.3, 0.25),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#1f2937')
        );
        monitorGroup.addChild(monitorBezel);

        const screenMaterial = new RedGPU.Material.ShaderMaterial(redGPUContext, {
            label: 'CCTVScreenMaterial',
            uniforms: {
                uTime: 0.0,
                uScanlineIntensity: 0.22,
            },
            textures: {
                uFeed: renderTargetTexture,
            },
            fragmentBody: `
                let feed = textureSample(uFeed, uFeedSampler, inputData.uv).rgb;
                let scan = sin(inputData.uv.y * 180.0 + uniforms.uTime * 6.0) * 0.5 + 0.5;
                let vignette = 1.0 - dot((inputData.uv - 0.5) * 1.15, (inputData.uv - 0.5) * 1.15);
                let crt = feed * (1.0 - uniforms.uScanlineIntensity * (1.0 - scan)) * clamp(vignette, 0.35, 1.0);
                return vec4<f32>(crt * vec3<f32>(0.92, 1.04, 0.96), 1.0);
            `,
        });

        const monitorScreen = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Plane(redGPUContext, 3.9, 2.9),
            screenMaterial
        );
        monitorScreen.z = 0.14;
        monitorGroup.addChild(monitorScreen);

        const config = {
            cctvSweep: true,
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.001;
            targetKnot.rotationY = time * 0.035;
            targetKnot.rotationX = time * 0.02;
            patrolCube.setPosition(-2.2 + Math.cos(t * 1.5) * 1.6, 0.8, 0.8 + Math.sin(t * 1.5) * 1.6);
            patrolCube.rotationY = time * 0.06;

            if (config.cctvSweep) {
                const angle = Math.sin(t * 0.7) * 0.65;
                cctvCamera.setPosition(-2.2 + Math.sin(angle) * 4.5, 3.2, 0.8 + Math.cos(angle) * 4.5);
                cctvCamera.lookAt(-2.2, 1.1, 0.8);
            }
            screenMaterial.setUniform('uTime', t);
        });

        renderTestPane(redGPUContext, renderTargetTexture, screenMaterial, config);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, renderTargetTexture, screenMaterial, config) => {
    const guiState = {
        resolution: 512,
        uScanlineIntensity: 0.22,
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'RenderTargetTexture', expanded: true});
            folder.addBinding(config, 'cctvSweep');
            folder.addBinding(guiState, 'resolution', {
                options: {
                    '256 x 192': 256,
                    '512 x 384': 512,
                    '1024 x 768': 1024,
                },
            }).on('change', (ev) => {
                renderTargetTexture.resize(ev.value, Math.round(ev.value * 0.75));
            });
            folder.addBinding(guiState, 'uScanlineIntensity', {min: 0, max: 0.6, step: 0.01}).on('change', (ev) => {
                screenMaterial.setUniform('uScanlineIntensity', ev.value);
            });
        }
    });
};
