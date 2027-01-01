import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Ring Primitive 예제
 * [EN] Ring Primitive example
 *
 * [KO] Ring 지오메트리를 토폴로지별로 비교하고, 평면(Grid)과 방사형(Radial) UV 매핑 차이 및 생성 파라미터를 실시간으로 제어합니다.
 * [EN] Compares Ring geometry across topologies, showing planar (Grid) vs radial UV mapping, and controls its parameters in real-time.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 9.2;
        controller.tilt = -40;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.85;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const meshes = createPrimitive(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, meshes);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createPrimitive = (redGPUContext, scene) => {
    const createPBRMaterial = (baseColorFactor, metallicFactor, roughnessFactor) => {
        const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
        mat.baseColorFactor = baseColorFactor;
        mat.metallicFactor = metallicFactor;
        mat.roughnessFactor = roughnessFactor;
        return mat;
    };
    const createUVMaterial = () => {
        const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
        mat.baseColorTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/UV_Grid_Sm.jpg');
        mat.metallicFactor = 0.05;
        mat.roughnessFactor = 0.45;
        return mat;
    };

    // [KO] Ring 지오메트리 생성 (innerRadius, outerRadius, thetaSegments, phiSegments, thetaStart, thetaLength, isRadial)
    // [EN] Create Ring geometry (innerRadius, outerRadius, thetaSegments, phiSegments, thetaStart, thetaLength, isRadial)
    const geometry = new RedGPU.Primitive.Ring(redGPUContext, 0.5, 1, 64, 1, 0, Math.PI * 2, false);

    // [KO] 하나의 지오메트리를 공유하며 토폴로지(LINE_LIST / TRIANGLE_LIST / POINT_LIST) 및 재질별로 비교 배치
    // [EN] Share one geometry and compare across topologies (LINE_LIST / TRIANGLE_LIST / POINT_LIST) and materials
    const GAP = 2.8;
    const items = [
        {
            material: new RedGPU.Material.ColorMaterial(redGPUContext, '#38bdf8'),
            topology: RedGPU.GPU_PRIMITIVE_TOPOLOGY.LINE_LIST,
            text: 'Line List'
        },
        {material: createPBRMaterial([0.85, 0.72, 0.45, 1.0], 0.85, 0.2), text: 'PBR'},
        {material: createUVMaterial(), text: 'UV Grid'},
        {
            material: new RedGPU.Material.ColorMaterial(redGPUContext, '#ffffff'),
            topology: RedGPU.GPU_PRIMITIVE_TOPOLOGY.POINT_LIST,
            text: 'Point List'
        },
    ];

    const meshes = items.map(({material, topology, text}, index) => {
        const x = GAP * (index - 1.5);
        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        if (topology) mesh.primitiveState.topology = topology;
        mesh.setPosition(x, 0, 0);
        scene.addChild(mesh);

        const label = new RedGPU.Display.TextField3D(redGPUContext);
        label.setPosition(x, 1.35, 0);
        label.text = text;
        label.color = '#e2e8f0';
        label.background = 'transparent';
        label.fontSize = 26;
        label.worldSize = 0.32;
        scene.addChild(label);

        return mesh;
    });

    return meshes;
};

const renderTestPane = (redGPUContext, meshes) => {
    const config = {
        innerRadius: 0.5,
        outerRadius: 1,
        thetaSegments: 64,
        phiSegments: 1,
        thetaStart: 0,
        thetaLength: Math.PI * 2,
        isRadial: false,
        cullMode: RedGPU.GPU_CULL_MODE.BACK,
    };

    const updateGeometry = () => {
        const geometry = new RedGPU.Primitive.Ring(
            redGPUContext,
            config.innerRadius, config.outerRadius,
            config.thetaSegments, config.phiSegments,
            config.thetaStart, config.thetaLength,
            config.isRadial
        );
        meshes.forEach((mesh) => mesh.geometry = geometry);
    };

    const updateCullMode = () => {
        meshes.forEach((mesh) => mesh.primitiveState.cullMode = config.cullMode);
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const geometryFolder = pane.addFolder({title: 'Geometry', expanded: true});
            geometryFolder.addBinding(config, 'innerRadius', {min: 0, max: 5, step: 0.1}).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'outerRadius', {
                min: 0.1,
                max: 5,
                step: 0.1
            }).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'thetaSegments', {
                min: 3,
                max: 128,
                step: 1
            }).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'phiSegments', {min: 1, max: 32, step: 1}).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'thetaStart', {
                min: 0,
                max: Math.PI * 2,
                step: 0.1
            }).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'thetaLength', {
                min: 0,
                max: Math.PI * 2,
                step: 0.1
            }).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'isRadial').on('change', updateGeometry);

            const primitiveStateFolder = pane.addFolder({title: 'PrimitiveState', expanded: true});
            primitiveStateFolder.addBinding(config, 'cullMode', {
                options: {
                    NONE: RedGPU.GPU_CULL_MODE.NONE,
                    BACK: RedGPU.GPU_CULL_MODE.BACK,
                    FRONT: RedGPU.GPU_CULL_MODE.FRONT,
                }
            }).on('change', updateCullMode);
        }
    });
};
