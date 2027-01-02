import RedGPUExampleHelper from "@redgpu/example-helper";
import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

/**
 * [KO] GLTF Physics 예제
 * [EN] GLTF Physics example
 *
 * [KO] GLTF 모델을 로드하고 물리 엔진을 적용하여 충돌 처리를 수행하는 방법을 보여줍니다.
 * [EN] Demonstrates how to load GLTF models and apply the physics engine to handle collisions.
 */

RedGPU.init(
	canvas,
	async (redGPUContext) => {
		// [KO] 카메라 설정
		// [EN] Camera setup
		const controller = new RedGPU.Camera.OrbitController(redGPUContext);
		controller.distance = 40;
		controller.tilt = -35;
		controller.centerY = 5;

		const scene = new RedGPU.Display.Scene();
		const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
		redGPUContext.addView(view);

		const physicsEngine = new RapierPhysics();
		await physicsEngine.init();
		scene.physicsEngine = physicsEngine;

		const directionalLight = new RedGPU.Light.DirectionalLight();
		scene.lightManager.addDirectionalLight(directionalLight);

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../assets/hdr/the_sky_is_on_fire_1k.hdr');
		view.ibl = ibl;
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.9;
        view.skybox = skybox;

		const SPACING = 10;
		const GRID_SIZE = 3;
		const ballGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.4);

		// [KO] 바닥 생성 (50m x 50m)
		// [EN] Create ground (50m x 50m)
        const groundMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        groundMaterial.baseColorFactor = [0.12, 0.14, 0.18, 1.0];
        groundMaterial.metallicFactor = 0.1;
        groundMaterial.roughnessFactor = 0.85;
		const ground = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Box(redGPUContext),
            groundMaterial
		);
		ground.receiveShadow = true;
		ground.y = -0.5;
		ground.scaleX = 50;
		ground.scaleY = 1;
		ground.scaleZ = 50;
		scene.addChild(ground);
		physicsEngine.createBody(ground, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		// [KO] GLTF 모델 로드 및 정적 메쉬 콜라이더 적용
		// [EN] Load GLTF models and apply static mesh colliders
		const modelURL = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb';
		
		for (let ix = -1; ix <= 1; ix++) {
			for (let iz = -1; iz <= 1; iz++) {
				new RedGPU.GLTFLoader(redGPUContext, modelURL, (v) => {
					const model = v['resultMesh'];
					const randomScale = 1.0 + (Math.random() * 2.0);
					model.scaleX = randomScale;
					model.scaleY = randomScale;
					model.scaleZ = randomScale;
					model.x = ix * SPACING;
					model.y = 2;
					model.z = iz * SPACING;
					model.children.forEach((child) => {
						child.castShadow = true;
						child.receiveShadow = true;
					});
					scene.addChild(model);
					view.update();
					physicsEngine.createBody(model, {
						type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
						shape: RedGPU.Physics.PHYSICS_SHAPE.MESH,
						friction: 0.3
					});
				});
			}
		}

		const activeBalls = [];
        const ballPalette = [
            [0.92, 0.32, 0.28, 1.0],
            [0.94, 0.66, 0.22, 1.0],
            [0.24, 0.76, 0.58, 1.0],
            [0.24, 0.58, 0.94, 1.0],
            [0.64, 0.42, 0.92, 1.0],
            [0.92, 0.88, 0.82, 1.0],
        ];
        const ballMaterials = ballPalette.map((color) => {
            const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
            mat.baseColorFactor = color;
            mat.metallicFactor = 0.25;
            mat.roughnessFactor = 0.3;
            return mat;
        });

		const createBall = () => {
			const ball = new RedGPU.Display.Mesh(
				redGPUContext,
				ballGeo,
                ballMaterials[Math.floor(Math.random() * ballMaterials.length)]
			);
			ball.castShadow = true;
			ball.receiveShadow = true;
			const gridIdxX = Math.floor(Math.random() * GRID_SIZE) - 1; 
			const gridIdxZ = Math.floor(Math.random() * GRID_SIZE) - 1; 
			ball.x = (gridIdxX * SPACING) + (Math.random() * 4 - 2);
			ball.y = 10;
			ball.z = (gridIdxZ * SPACING) + (Math.random() * 4 - 2);
			scene.addChild(ball);

			const body = physicsEngine.createBody(ball, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
				shape: RedGPU.Physics.PHYSICS_SHAPE.SPHERE,
				mass: 2,
				restitution: 0.6
			});
			const ballInfo = { mesh: ball, body };
			activeBalls.push(ballInfo);
			setTimeout(() => {
				const idx = activeBalls.indexOf(ballInfo);
				if (idx > -1) {
					physicsEngine.removeBody(body);
					scene.removeChild(ball);
					activeBalls.splice(idx, 1);
				}
			}, 8000);
		};

		const resetScene = () => {
			activeBalls.forEach(item => {
				physicsEngine.removeBody(item.body);
				scene.removeChild(item.mesh);
			});
			activeBalls.length = 0;
		};

		setInterval(createBall, 300);
		const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

		renderTestPane(redGPUContext, resetScene);
	},
	(failReason) => {
		console.error('Initialization failed:', failReason);
	}
);

const renderTestPane = async (redGPUContext, resetScene) => {
	
	new RedGPUExampleHelper(redGPUContext, {
		gui: (pane) => {
			pane.addButton({ title: 'Reset Balls' }).on('click', () => resetScene());
		}
	});
};
