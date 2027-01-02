import RedGPUExampleHelper from "@redgpu/example-helper";
import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

/**
 * [KO] Kinematic 예제
 * [EN] Kinematic example
 *
 * [KO] 키네마틱(Kinematic) 물리 바디를 사용하여 사용자가 직접 제어하는 움직이는 장애물을 구현하는 방법을 보여줍니다.
 * [EN] Demonstrates how to implement a user-controlled moving obstacle using kinematic physics bodies.
 */

RedGPU.init(
	canvas,
	async (redGPUContext) => {
		// [KO] 카메라 컨트롤러 설정 (OrbitController)
		// [EN] Set up camera controller (OrbitController)
		const controller = new RedGPU.Camera.OrbitController(redGPUContext);
		controller.distance = 30;
		controller.tilt = -30;

		const scene = new RedGPU.Display.Scene();

		// [KO] 3D 뷰 생성 및 설정
		// [EN] Create and configure 3D view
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

		// [KO] 물리 엔진(Rapier) 초기화 및 설정
		// [EN] Initialize and configure physics engine (Rapier)
		const physicsEngine = new RapierPhysics();
		await physicsEngine.init();
		scene.physicsEngine = physicsEngine;

		// [KO] 조명 설정: 환경광과 방향광
		// [EN] Lighting setup: Ambient and Directional lights
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#fff7eb', 80000);
		scene.lightManager.addDirectionalLight(directionalLight);

		// [KO] 바닥 생성 및 정적(Static) 물리 바디 적용
		// [EN] Create ground and apply Static physics body
		const groundMesh = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Ground(redGPUContext, 30, 30),
			createPBRMaterial('#5c6474', 0.05, 0.85)
		);
		groundMesh.receiveShadow = true;
		scene.addChild(groundMesh);
		physicsEngine.createBody(groundMesh, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		// [KO] 키네마틱(Kinematic) 장애물 생성: 사용자 코드에 의해 직접 애니메이션되는 물리 객체
		// [EN] Create Kinematic obstacle: A physics object directly animated by user code
		const obstacleMesh = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Box(redGPUContext),
            createPBRMaterial('#d4a538', 0.75, 0.24)
		);
		obstacleMesh.castShadow = true;
		obstacleMesh.receiveShadow = true;
		obstacleMesh.scaleX = 15;
		obstacleMesh.scaleY = 1;
		obstacleMesh.scaleZ = 1;
		obstacleMesh.y = 1;
		scene.addChild(obstacleMesh);
		const obstacleBody = physicsEngine.createBody(obstacleMesh, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.KINEMATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		const activeObjects = [];
        const studioPalette = ['#e07a5f', '#3d5a80', '#81b29a', '#f2cc8f', '#98c1d9', '#b56576'];
        const getRandomColor = () => studioPalette[Math.floor(Math.random() * studioPalette.length)];

		// [KO] 동적(Dynamic) 객체 생성 함수 (박스 또는 구체 랜덤)
		// [EN] Dynamic object creation function (Random Box or Sphere)
		const spawnObject = () => {
			const isBox = Math.random() > 0.5;
			const geometry = isBox 
				? new RedGPU.Primitive.Box(redGPUContext) 
				: new RedGPU.Primitive.Sphere(redGPUContext, 0.5);
			const physicsShape = isBox 
				? RedGPU.Physics.PHYSICS_SHAPE.BOX 
				: RedGPU.Physics.PHYSICS_SHAPE.SPHERE;

			const mesh = new RedGPU.Display.Mesh(
				redGPUContext,
				geometry,
                createPBRMaterial(getRandomColor())
			);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			mesh.x = Math.random() * 10 - 5;
			mesh.y = 15;
			mesh.z = Math.random() * 10 - 5;
			scene.addChild(mesh);

			const body = physicsEngine.createBody(mesh, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
				shape: physicsShape,
				mass: 1,
				restitution: 0.5
			});
			activeObjects.push({mesh, body});
		};

		// [KO] 씬 초기화 함수
		// [EN] Scene reset function
		const resetScene = () => {
			activeObjects.forEach(item => {
				physicsEngine.removeBody(item.body);
				scene.removeChild(item.mesh);
			});
			activeObjects.length = 0;
		};

		setInterval(spawnObject, 500);

		const renderer = new RedGPU.Renderer();
		// [KO] 매 프레임 실행될 렌더링 루프
		// [EN] Rendering loop to be executed every frame
        renderer.start(redGPUContext, (time) => {
			// [KO] 키네마틱 바디의 회전을 매 프레임 업데이트
			// [EN] Update the rotation of the kinematic body every frame
			const speed = 0.001;
			const angle = time * speed;
			obstacleBody.nativeBody.setNextKinematicRotation({x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2)});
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
			pane.addButton({title: 'Reset Scene'}).on('click', () => resetScene());
		}
	});
};
