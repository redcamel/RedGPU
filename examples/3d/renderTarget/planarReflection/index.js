import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] RenderTargetTexture - 평면 거울 반사 예제
 * [EN] RenderTargetTexture - Planar Mirror Reflection Example
 *
 * [KO] Y축 대칭 반사 카메라로 RenderTargetTexture를 오프스크린 렌더링해 바닥 메쉬에 실시간 거울 반사를 구현합니다.
 * [EN] Renders a Y-mirrored reflection camera into a RenderTargetTexture to achieve real-time planar mirror reflection on the floor.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 10;
        controller.tilt = -22;
        controller.pan = 25;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#101524');

        const light = new RedGPU.Light.DirectionalLight([-1, -2, -1]);
        scene.lightManager.addDirectionalLight(light);
        scene.lightManager.ambientLight = new RedGPU.Light.AmbientLight('#c7d2fe', 0.55);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        // [KO] 메인 뷰와 동일한 종횡비를 유지하는 오프스크린 반사 RenderTargetTexture 및 반사 카메라 뷰 생성
        // [EN] Create offscreen reflection RenderTargetTexture matching the main view aspect ratio
        const state = {
            resolution: 512,
        };
        const getReflectionSize = () => {
            const {width, height} = view.pixelRectObject;
            const aspect = height > 0 ? width / height : 1;
            return {
                width: Math.max(1, Math.round(state.resolution * aspect)),
                height: state.resolution,
            };
        };

        const initSize = getReflectionSize();
        const reflectionTarget = new RedGPU.Resource.RenderTargetTexture(redGPUContext, {
            width: initSize.width,
            height: initSize.height,
            useMipmap: true,
            label: 'PlanarReflectionRT',
        });

        const syncReflectionResolution = () => {
            const nextSize = getReflectionSize();
            reflectionTarget.resize(nextSize.width, nextSize.height);
        };
        view.onResize = syncReflectionResolution;

        const reflectionCamera = new RedGPU.Camera.PerspectiveCamera();
        const reflectionView = new RedGPU.Display.View3D(redGPUContext, scene, reflectionCamera);
        reflectionView.renderTarget = reflectionTarget;

        // [KO] 반사 대상 3D 오브젝트 구성
        // [EN] Create 3D objects to be reflected on the mirror floor
        const torusKnot = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.TorusKnot(redGPUContext, 1.1, 0.35, 128, 32),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#38bdf8')
        );
        torusKnot.y = 2.0;
        scene.addChild(torusKnot);

        const orbiterA = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 1, 1, 1),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#f97316')
        );
        orbiterA.setPosition(-3, 1.2, 0);
        scene.addChild(orbiterA);

        const orbiterB = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.75, 32, 32),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#a855f7')
        );
        orbiterB.setPosition(3, 1.3, 0);
        scene.addChild(orbiterB);

        // [KO] RenderTargetTexture를 샘플링하는 평면 거울 바닥 메쉬
        // [EN] Mirror floor mesh sampling the offscreen RenderTargetTexture
        const uFloorColor = new RedGPU.Color.ColorRGBA(28, 36, 56, 1);
        const mirrorMaterial = new RedGPU.Material.ShaderMaterial(redGPUContext, {
            label: 'PlanarMirrorMaterial',
            uniforms: {
                uFloorColor,
                uReflectivity: 0.78,
            },
            textures: {
                uReflection: reflectionTarget,
            },
            fragmentBody: `
                let screenSize = vec2<f32>(systemUniforms.resolution.x, systemUniforms.resolution.y);
                let reflUV = vec2<f32>(inputData.position.x / screenSize.x, 1.0 - inputData.position.y / screenSize.y);
                let reflColor = textureSample(uReflection, uReflectionSampler, reflUV).rgb;

                let N = normalize(inputData.vertexNormal);
                let V = normalize(systemUniforms.camera.cameraPosition - inputData.vertexPosition);
                let fresnel = mix(0.65, 1.0, pow(1.0 - max(dot(N, V), 0.0), 3.0));

                let checker = floor(inputData.uv.x * 12.0) + floor(inputData.uv.y * 12.0);
                let tileShade = mix(0.75, 1.0, checker % 2.0);
                let baseCol = uniforms.uFloorColor.rgb * tileShade;

                let finalCol = mix(baseCol, reflColor, clamp(uniforms.uReflectivity * fresnel, 0.0, 1.0));
                return vec4<f32>(finalCol, 1.0);
            `,
        });

        const floorMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Plane(redGPUContext, 14, 14),
            mirrorMaterial
        );
        floorMesh.rotationX = -90;
        scene.addChild(floorMesh);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.001;
            torusKnot.rotationY = time * 0.03;
            torusKnot.rotationX = time * 0.015;
            orbiterA.setPosition(Math.cos(t) * 3.2, 1.3 + Math.sin(t * 2) * 0.4, Math.sin(t) * 3.2);
            orbiterA.rotationY = time * 0.05;
            orbiterB.setPosition(Math.cos(t + Math.PI) * 3.2, 1.4 + Math.cos(t * 2) * 0.4, Math.sin(t + Math.PI) * 3.2);

            // [KO] 메인 카메라의 Y축 대칭 반사 위치로 반사 카메라 동기화 후 바닥을 숨기고 오프스크린 렌더링
            // [EN] Mirror main camera across Y=0, hide floor mesh, and render offscreen reflection
            controller.update(view, time);
            const mainCam = view.rawCamera;
            reflectionCamera.fieldOfView = mainCam.fieldOfView;
            reflectionCamera.setPosition(mainCam.x, -mainCam.y, mainCam.z);
            reflectionCamera.lookAt(controller.centerX, -controller.centerY, controller.centerZ);

            floorMesh.visible = false;
            renderer.renderToTarget(reflectionView, reflectionTarget);
            floorMesh.visible = true;
        });

        renderTestPane(redGPUContext, state, syncReflectionResolution, mirrorMaterial, uFloorColor);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, state, syncReflectionResolution, mirrorMaterial, uFloorColor) => {
    const config = {
        uReflectivity: 0.78,
        uFloorColor: uFloorColor.hex,
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'RenderTargetTexture', expanded: true});
            folder.addBinding(state, 'resolution', {
                options: {
                    '256p': 256,
                    '512p': 512,
                    '1024p': 1024,
                },
            }).on('change', () => {
                syncReflectionResolution();
            });
            folder.addBinding(config, 'uReflectivity', {min: 0, max: 1, step: 0.01}).on('change', (ev) => {
                mirrorMaterial.setUniform('uReflectivity', ev.value);
            });
            folder.addBinding(config, 'uFloorColor').on('change', (ev) => {
                uFloorColor.setColorByHEX(ev.value);
                mirrorMaterial.setUniform('uFloorColor', uFloorColor);
            });
        }
    });
};
