import RedGPUExampleHelper from "@redgpu/example-helper";
import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

/**
 * [KO] Raycast 예제
 * [EN] Raycast example
 *
 * [KO] 물리 엔진의 레이캐스트(Raycast) 기능을 시연합니다.
 * [EN] Demonstrates the Raycast feature of the physics engine.
 */

RedGPU.init(
	canvas,
	async (redGPUContext) => {
		const controller = new RedGPU.Camera.OrbitController(redGPUContext);
		controller.distance = 30;
		controller.tilt = -30;

		const scene = new RedGPU.Display.Scene();
		const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 1.0;
		redGPUContext.addView(view);

        const hexToLinear = (hex) => {
            const c = parseInt(hex.slice(1), 16);
            return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => Math.pow(v, 2.2));
        };
        const createPBRMaterial = (hex = '#d4d4d8', metallic = 0.2, roughness = 0.32) => {
            const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
            mat.baseColorFactor = [...hexToLinear(hex), 1.0];
            mat.metallicFactor = metallic;
            mat.roughnessFactor = roughness;
            return mat;
        };

		// [KO] 물리 엔진 설정
		// [EN] Set up physics engine
		const physicsEngine = new RapierPhysics();
		await physicsEngine.init();
		scene.physicsEngine = physicsEngine;

		// [KO] 조명 설정
		// [EN] Set up lighting
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#fff7eb', 80000));

		// [KO] 바닥 생성
		// [EN] Create ground
        const groundMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Ground(redGPUContext, 30, 30),
			createPBRMaterial('#5c6474', 0.05, 0.85)
        );
		groundMesh.receiveShadow = true;
		scene.addChild(groundMesh);
		physicsEngine.createBody(groundMesh, { type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC, shape: RedGPU.Physics.PHYSICS_SHAPE.BOX });

        const studioPalette = ['#e07a5f', '#3d5a80', '#81b29a', '#f2cc8f', '#98c1d9', '#b56576'];
        const getRandomColor = () => studioPalette[Math.floor(Math.random() * studioPalette.length)];

		const activeObjects = [];
		const createBox = (i) => {
            const mesh = new RedGPU.Display.Mesh(
                redGPUContext,
                new RedGPU.Primitive.Box(redGPUContext),
                createPBRMaterial('#cccccc', 0.75, 0.24)
            );
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			mesh.setPosition((Math.random() * 10) - 5, 2 + (i * 1.5), (Math.random() * 10) - 5);
			scene.addChild(mesh);

			const body = physicsEngine.createBody(mesh, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
				shape: RedGPU.Physics.PHYSICS_SHAPE.BOX,
				mass: 1, linearDamping: 0.5, angularDamping: 0.5
			});
			activeObjects.push({ mesh, body });

			mesh.addListener('click', (e) => {
				const dir = e.ray.direction;
				body.applyImpulse({ x: dir[0] * 40, y: (dir[1] * 40) + 15, z: dir[2] * 40 });
                e.target.material.baseColorFactor = [...hexToLinear(getRandomColor()), 1.0];
			});
		};

		const initScene = () => { for (let i = 0; i < 20; i++) createBox(i); };
		const resetScene = () => {
			activeObjects.forEach(item => { physicsEngine.removeBody(item.body); scene.removeChild(item.mesh); });
			activeObjects.length = 0;
			initScene();
		};

		initScene();
		new RedGPU.Renderer().start(redGPUContext);
		renderTestPane(redGPUContext, resetScene);
	},
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = async (redGPUContext, resetScene) => {
	
	new RedGPUExampleHelper(redGPUContext, {
		gui: (pane) => {
			pane.addBlade({ view: 'text', label: 'Guide', value: 'Click boxes to push them!', parse: (v) => v, readonly: true });
			pane.addButton({ title: 'Reset Scene' }).on('click', () => resetScene());
		}
	});
};
