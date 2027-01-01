import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Mesh LookAt 예제
 * [EN] Mesh LookAt example
 *
 * [KO] lookAt()을 사용해 다수의 메시가 움직이는 타겟을 실시간으로 바라보도록 회전시킵니다.
 * [EN] Uses lookAt() to rotate many meshes so they face a moving target in real-time.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1.8;
        controller.distance = 17.5;
        controller.pan = 24;
        controller.tilt = -28;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/field.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.88;
        view.grid = true;
        redGPUContext.addView(view);

        const meshes = createPointerGrid(redGPUContext, scene);

        const targetMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        targetMaterial.baseColorFactor = [0.96, 0.26, 0.26, 1.0];
        targetMaterial.metallicFactor = 0.78;
        targetMaterial.roughnessFactor = 0.18;

        const targetObject = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.72, 28, 28),
            targetMaterial
        );
        targetObject.setPosition(0, 4, 0);

        const targetLabel = new RedGPU.Display.TextField3D(redGPUContext);
        targetLabel.useBillboard = true;
        targetLabel.text = 'Target';
        targetLabel.color = '#e2e8f0';
        targetLabel.background = 'transparent';
        targetLabel.fontSize = 26;
        targetLabel.worldSize = 0.42;
        targetLabel.y = 1.15;
        targetObject.addChild(targetLabel);
        scene.addChild(targetObject);

        const state = {autoMove: true};
        let elapsed = 0;
        let lastTime = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min((time - lastTime) * 0.001, 0.05) : 0;
            lastTime = time;

            if (state.autoMove) {
                elapsed += deltaTime;
                targetObject.setPosition(
                    Math.sin(elapsed) * 6.5,
                    3.6 + Math.sin(elapsed * 1.5) * 1.8,
                    Math.cos(elapsed) * 6.5
                );
            }

            // [KO] 모든 포인터 메시가 타겟 좌표를 바라보도록 회전
            // [EN] Rotate every pointer mesh to face the target position
            const tx = targetObject.x;
            const ty = targetObject.y;
            const tz = targetObject.z;
            for (let i = 0, len = meshes.length; i < len; i++) {
                meshes[i].lookAt(tx, ty, tz);
            }
        });

        renderTestPane(redGPUContext, targetObject, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createPointerGrid = (redGPUContext, scene) => {
    const bodyGeometry = new RedGPU.Primitive.Box(redGPUContext, 0.72, 0.5, 1.25);
    const noseGeometry = new RedGPU.Primitive.Cylinder(redGPUContext, 0.03, 0.36, 0.85, 16);

    const bodyMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    bodyMaterial.baseColorFactor = [0.22, 0.50, 0.86, 1.0];
    bodyMaterial.metallicFactor = 0.6;
    bodyMaterial.roughnessFactor = 0.24;

    const noseMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    noseMaterial.baseColorFactor = [0.20, 0.86, 0.54, 1.0];
    noseMaterial.metallicFactor = 0.65;
    noseMaterial.roughnessFactor = 0.22;

    const meshes = [];
    const spacing = 3.2;

    for (let gx = -2; gx <= 2; gx++) {
        for (let gz = -2; gz <= 2; gz++) {
            const mesh = new RedGPU.Display.Mesh(redGPUContext, bodyGeometry, bodyMaterial);
            mesh.setPosition(gx * spacing, 1.0, gz * spacing);

            // [KO] 메시의 앞방향(-Z)을 가리키는 전방 노즈 콘
            // [EN] Forward nose cone pointing along the mesh's -Z forward axis
            const nose = new RedGPU.Display.Mesh(redGPUContext, noseGeometry, noseMaterial);
            nose.rotationX = -90;
            nose.z = -1.05;
            mesh.addChild(nose);

            scene.addChild(mesh);
            meshes.push(mesh);
        }
    }
    return meshes;
};

const renderTestPane = (redGPUContext, targetObject, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(state, 'autoMove');

            const targetFolder = pane.addFolder({title: 'Target Position', expanded: true});
            targetFolder.addBinding(targetObject, 'x', {min: -10, max: 10, step: 0.1});
            targetFolder.addBinding(targetObject, 'y', {min: 0.5, max: 10, step: 0.1});
            targetFolder.addBinding(targetObject, 'z', {min: -10, max: 10, step: 0.1});

            pane.addButton({title: 'Reset'}).on('click', () => {
                state.autoMove = true;
                targetObject.setPosition(0, 4, 0);
                pane.refresh();
            });
        }
    });
};
