import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Cylinder Primitive 예제
 * [EN] Cylinder Primitive example
 *
 * [KO] Cylinder 지오메트리를 토폴로지별로 비교하고, 캡(cap)의 평면(Grid)·방사형(Radial) UV 매핑 차이 및 생성 파라미터를 실시간으로 제어합니다.
 * [EN] Compares Cylinder geometry across topologies, showing planar (Grid) vs radial cap UV mapping, and controls its parameters in real-time.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 10.2;
        controller.tilt = -22;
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

    // [KO] Cylinder 지오메트리 생성 (radiusTop, radiusBottom, height, radialSegments, heightSegments, capTop, capBottom, thetaStart, thetaLength, isRadialTop, isRadialBottom)
    // [EN] Create Cylinder geometry (radiusTop, radiusBottom, height, radialSegments, heightSegments, capTop, capBottom, thetaStart, thetaLength, isRadialTop, isRadialBottom)
    const geometry = new RedGPU.Primitive.Cylinder(redGPUContext, 0.8, 0.8, 2, 32, 8, true, true, 0, Math.PI * 2, false, false);

    // [KO] 하나의 지오메트리를 공유하며 토폴로지(LINE_LIST / TRIANGLE_LIST / POINT_LIST) 및 재질별로 비교 배치
    // [EN] Share one geometry and compare across topologies (LINE_LIST / TRIANGLE_LIST / POINT_LIST) and materials
    const GAP = 3.1;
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
        label.setPosition(x, 1.75, 0);
        label.text = text;
        label.color = '#e2e8f0';
        label.background = 'transparent';
        label.fontSize = 26;
        label.worldSize = 0.34;
        scene.addChild(label);

        return mesh;
    });

    return meshes;
};

const renderTestPane = (redGPUContext, meshes) => {
    const config = {
        radiusTop: 0.8,
        radiusBottom: 0.8,
        height: 2,
        radialSegments: 32,
        heightSegments: 8,
        capTop: true,
        capBottom: true,
        isRadialTop: false,
        isRadialBottom: false,
        cullMode: RedGPU.GPU_CULL_MODE.BACK,
    };

    const updateGeometry = () => {
        const geometry = new RedGPU.Primitive.Cylinder(
            redGPUContext,
            config.radiusTop, config.radiusBottom, config.height,
            config.radialSegments, config.heightSegments,
            config.capTop, config.capBottom,
            0, Math.PI * 2,
            config.isRadialTop, config.isRadialBottom
        );
        meshes.forEach((mesh) => mesh.geometry = geometry);
    };

    const updateCullMode = () => {
        meshes.forEach((mesh) => mesh.primitiveState.cullMode = config.cullMode);
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const geometryFolder = pane.addFolder({title: 'Geometry', expanded: true});
            geometryFolder.addBinding(config, 'radiusTop', {min: 0, max: 2, step: 0.1}).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'radiusBottom', {min: 0, max: 2, step: 0.1}).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'height', {min: 0.5, max: 5, step: 0.1}).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'radialSegments', {
                min: 3,
                max: 128,
                step: 1
            }).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'heightSegments', {
                min: 1,
                max: 64,
                step: 1
            }).on('change', updateGeometry);
            geometryFolder.addBinding(config, 'capTop').on('change', updateGeometry);
            geometryFolder.addBinding(config, 'capBottom').on('change', updateGeometry);
            geometryFolder.addBinding(config, 'isRadialTop').on('change', updateGeometry);
            geometryFolder.addBinding(config, 'isRadialBottom').on('change', updateGeometry);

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
