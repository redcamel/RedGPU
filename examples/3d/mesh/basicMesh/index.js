import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Basic Mesh 예제
 * [EN] Basic Mesh example
 *
 * [KO] 지오메트리와 재질로 Mesh를 생성하고 위치·크기·회전 및 재질 교체를 실시간으로 제어합니다.
 * [EN] Creates a Mesh from geometry and material, and controls its position, scale, rotation, and material in real-time.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1;
        controller.distance = 6.5;
        controller.pan = 32;
        controller.tilt = -24;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.88;
        view.axis = true;
        view.grid = true;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        // [KO] 지오메트리 + 재질 조합으로 Mesh 생성 후 씬에 추가
        // [EN] Create a Mesh from geometry + material and add it to the scene
        const geometry = new RedGPU.Primitive.Box(redGPUContext, 2, 2, 2);
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = [0.22, 0.56, 0.92, 1.0];
        material.metallicFactor = 0.55;
        material.roughnessFactor = 0.22;
        const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
        mesh.y = 1;
        scene.addChild(mesh);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, mesh);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, mesh) => {
    // [KO] 지오메트리와 재질은 런타임에 교체 가능 (미리 생성한 인스턴스를 재사용)
    // [EN] Geometry and material can be swapped at runtime (reuse pre-created instances)
    const geometries = {
        Box: mesh.geometry,
        Sphere: new RedGPU.Primitive.Sphere(redGPUContext, 1.15, 32, 32),
        Torus: new RedGPU.Primitive.Torus(redGPUContext, 0.85, 0.32, 32, 32),
    };
    const materials = {
        PBR: mesh.material,
        Bitmap: new RedGPU.Material.BitmapMaterial(
            redGPUContext,
            new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/texture/crate.png')
        ),
        Color: new RedGPU.Material.ColorMaterial(redGPUContext, '#e07a5f'),
    };
    const config = {geometry: 'Box', material: 'PBR'};

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(config, 'geometry', {
                options: {Box: 'Box', Sphere: 'Sphere', Torus: 'Torus'}
            }).on('change', (evt) => {
                mesh.geometry = geometries[evt.value];
            });
            pane.addBinding(config, 'material', {
                options: {PBR: 'PBR', Bitmap: 'Bitmap', Color: 'Color'}
            }).on('change', (evt) => {
                mesh.material = materials[evt.value];
            });

            const positionFolder = pane.addFolder({title: 'Position', expanded: true});
            positionFolder.addBinding(mesh, 'x', {min: -10, max: 10, step: 0.1});
            positionFolder.addBinding(mesh, 'y', {min: -10, max: 10, step: 0.1});
            positionFolder.addBinding(mesh, 'z', {min: -10, max: 10, step: 0.1});

            const scaleFolder = pane.addFolder({title: 'Scale', expanded: true});
            scaleFolder.addBinding(mesh, 'scaleX', {min: 0.1, max: 5, step: 0.1});
            scaleFolder.addBinding(mesh, 'scaleY', {min: 0.1, max: 5, step: 0.1});
            scaleFolder.addBinding(mesh, 'scaleZ', {min: 0.1, max: 5, step: 0.1});

            const rotationFolder = pane.addFolder({title: 'Rotation', expanded: true});
            rotationFolder.addBinding(mesh, 'rotationX', {min: 0, max: 360, step: 0.01});
            rotationFolder.addBinding(mesh, 'rotationY', {min: 0, max: 360, step: 0.01});
            rotationFolder.addBinding(mesh, 'rotationZ', {min: 0, max: 360, step: 0.01});

            pane.addButton({title: 'Reset'}).on('click', () => {
                config.geometry = 'Box';
                config.material = 'PBR';
                mesh.geometry = geometries.Box;
                mesh.material = materials.PBR;
                mesh.setPosition(0, 1, 0);
                mesh.setScale(1, 1, 1);
                mesh.setRotation(0, 0, 0);
                pane.refresh();
            });
        }
    });
};
