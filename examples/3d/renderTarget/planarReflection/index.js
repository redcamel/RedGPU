import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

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
        // [KO] 1. 메인 3D 뷰 및 반사 대상 오브젝트 생성
        // [EN] 1. Create main 3D view and reflected 3D objects
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 10;
        controller.tilt = -22;
        controller.pan = 25;

        const scene = new RedGPU.Display.Scene();
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -2, -1], '#fff7eb', 80000));

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/Cannon_Exterior.hdr', 28000);
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        skybox.blur = 0.6;

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = skybox;
        redGPUContext.addView(view);

        const {torusKnot, orbiterA, orbiterB} = createReflectedObjects(redGPUContext, scene);

        // [KO] 2. 메인 뷰와 종횡비를 맞춘 반사 RenderTargetTexture 및 반사 뷰 생성
        // [EN] 2. Create offscreen reflection RenderTargetTexture and view matching main view aspect ratio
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
        const renderTargetTexture = new RedGPU.Resource.RenderTargetTexture(redGPUContext, {
            width: initSize.width,
            height: initSize.height,
            useMipmap: true,
        });

        const syncReflectionResolution = () => {
            const nextSize = getReflectionSize();
            renderTargetTexture.resize(nextSize.width, nextSize.height);
        };
        view.onResize = syncReflectionResolution;

        const reflectionCamera = new RedGPU.Camera.PerspectiveCamera();
        const reflectionView = new RedGPU.Display.View3D(redGPUContext, scene, reflectionCamera);
        reflectionView.ibl = ibl;
        reflectionView.skybox = skybox;
        reflectionView.renderTarget = renderTargetTexture;

        // [KO] 3. 반사 RenderTargetTexture를 샘플링하는 평면 거울 바닥 메쉬 생성
        // [EN] 3. Create planar mirror floor mesh sampling the reflection RenderTargetTexture
        const uFloorColor = new RedGPU.Color.ColorRGBA(24, 30, 46, 1);
        const {floorMesh, mirrorMaterial} = createMirrorFloor(redGPUContext, scene, renderTargetTexture, uFloorColor);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.001;
            torusKnot.rotationY = time * 0.03;
            torusKnot.rotationX = time * 0.015;
            orbiterA.setPosition(Math.cos(t) * 3.2, 1.3 + Math.sin(t * 2) * 0.4, Math.sin(t) * 3.2);
            orbiterA.rotationY = time * 0.05;
            orbiterB.setPosition(Math.cos(t + Math.PI) * 3.2, 1.4 + Math.cos(t * 2) * 0.4, Math.sin(t + Math.PI) * 3.2);

            // [KO] 메인 카메라를 Y=0 대칭 반전하고 바닥을 숨긴 뒤 반사 텍스처에 렌더링
            // [EN] Mirror main camera across Y=0, hide floor mesh, and render into the reflection texture
            controller.update(view, time);
            const mainCam = view.rawCamera;
            reflectionCamera.fieldOfView = mainCam.fieldOfView;
            reflectionCamera.setPosition(mainCam.x, -mainCam.y, mainCam.z);
            reflectionCamera.lookAt(controller.centerX, -controller.centerY, controller.centerZ);

            floorMesh.visible = false;
            renderer.renderToTarget(reflectionView, renderTargetTexture);
            floorMesh.visible = true;
        });

        renderTestPane(redGPUContext, state, syncReflectionResolution, mirrorMaterial, uFloorColor);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createReflectedObjects = (redGPUContext, scene) => {
    const knotMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    knotMaterial.baseColorFactor = [0.22, 0.74, 0.97, 1.0];
    knotMaterial.metallicFactor = 0.88;
    knotMaterial.roughnessFactor = 0.12;
    const torusKnot = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.TorusKnot(redGPUContext, 1.1, 0.35, 128, 32),
        knotMaterial
    );
    torusKnot.y = 2.0;
    scene.addChild(torusKnot);

    const orbiterAMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    orbiterAMaterial.baseColorFactor = [0.98, 0.45, 0.09, 1.0];
    orbiterAMaterial.metallicFactor = 0.8;
    orbiterAMaterial.roughnessFactor = 0.18;
    const orbiterA = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 1, 1, 1),
        orbiterAMaterial
    );
    orbiterA.setPosition(-3, 1.2, 0);
    scene.addChild(orbiterA);

    const orbiterBMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    orbiterBMaterial.baseColorFactor = [0.66, 0.33, 0.97, 1.0];
    orbiterBMaterial.metallicFactor = 0.85;
    orbiterBMaterial.roughnessFactor = 0.14;
    const orbiterB = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.75, 32, 32),
        orbiterBMaterial
    );
    orbiterB.setPosition(3, 1.3, 0);
    scene.addChild(orbiterB);

    return {torusKnot, orbiterA, orbiterB};
};

const createMirrorFloor = (redGPUContext, scene, renderTargetTexture, uFloorColor) => {
    const mirrorMaterial = new RedGPU.Material.ShaderMaterial(redGPUContext, {
        uniforms: {
            uFloorColor,
            uReflectivity: 0.82,
        },
        textures: {
            uReflection: renderTargetTexture,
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

    return {floorMesh, mirrorMaterial};
};

const renderTestPane = (redGPUContext, state, syncReflectionResolution, mirrorMaterial, uFloorColor) => {
    const config = {
        uReflectivity: 0.82,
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
