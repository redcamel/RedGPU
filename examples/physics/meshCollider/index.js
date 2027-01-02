import RedGPUExampleHelper from "@redgpu/example-helper";
import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

/**
 * [KO] Mesh Collider 예제
 * [EN] Mesh Collider example
 *
 * [KO] 메시 콜라이더를 사용하여 복잡한 지형과의 충돌 처리를 보여줍니다.
 * [EN] Demonstrates collision handling with complex terrain using mesh colliders.
 */

RedGPU.init(
	canvas,
	async (redGPUContext) => {
		// [KO] 카메라 컨트롤러 설정
		// [EN] Set up camera controller
		const controller = new RedGPU.Camera.OrbitController(redGPUContext);
		controller.distance = 35;
		controller.tilt = -25;
		controller.centerY = 0;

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

		// [KO] 조명 설정
		// [EN] Lighting setup
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#fff7eb', 80000);
		scene.lightManager.addDirectionalLight(directionalLight);

		const createComplexStatic = (geometry, x, y, z, rx, color) => {
			const mesh = new RedGPU.Display.Mesh(
				redGPUContext,
				geometry,
                createPBRMaterial(color)
			);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			mesh.x = x;
			mesh.y = y;
			mesh.z = z;
			mesh.rotationX = rx;
			scene.addChild(mesh);

			// [KO] 메쉬 형태를 그대로 사용하는 정적 물리 바디 생성
			// [EN] Create a static physics body using the actual mesh shape
			physicsEngine.createBody(mesh, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
				shape: RedGPU.Physics.PHYSICS_SHAPE.MESH,
				friction: 0.5,
				restitution: 0.5
			});
		};

		// [KO] 현실적인 미터 단위 스케일로 지형 배치
		// [EN] Place terrain with realistic meter-unit scales
		createComplexStatic(
			new RedGPU.Primitive.Torus(redGPUContext, 4, 0.8, 32, 32),
			0,
			5,
			0,
			70,
			'#888888'
		);
		createComplexStatic(
			new RedGPU.Primitive.Torus(redGPUContext, 6, 0.8, 32, 32),
			0,
			0,
			0,
			110,
			'#707070'
		);
		createComplexStatic(
			new RedGPU.Primitive.TorusKnot(redGPUContext, 3, 0.8, 64, 16),
			0,
			-5,
			0,
			0,
			'#585858'
		);

		// [KO] 바닥 생성 및 물리 적용: 시인성을 위해 색상을 #666666으로 변경
		// [EN] Create ground and apply physics: Changed color to #666666 for better visibility
		const ground = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Ground(redGPUContext, 30, 30),
			createPBRMaterial('#5c6474', 0.05, 0.85)
		);
		ground.receiveShadow = true;
		ground.y = -10;
		scene.addChild(ground);
		physicsEngine.createBody(ground, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		const activeBalls = [];

        const studioPalette = ['#e07a5f', '#3d5a80', '#81b29a', '#f2cc8f', '#98c1d9', '#b56576'];
        const getRandomColor = () => studioPalette[Math.floor(Math.random() * studioPalette.length)];

		const createBall = () => {
			const ball = new RedGPU.Display.Mesh(
				redGPUContext,
				new RedGPU.Primitive.Sphere(redGPUContext, 0.1 + Math.random()),
                createPBRMaterial(getRandomColor())
			);
			ball.castShadow = true;
			ball.receiveShadow = true;
			ball.x = (Math.random() * 6) - 3;
			ball.y = 15;
			ball.z = (Math.random() * 6) - 3;
			scene.addChild(ball);

			const body = physicsEngine.createBody(ball, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
				shape: RedGPU.Physics.PHYSICS_SHAPE.SPHERE,
				mass: 1,
				restitution: 0.6
			});
			const ballInfo = { mesh: ball, body };
			activeBalls.push(ballInfo);

			// [KO] 성능을 위해 10초 후 구슬 제거
			// [EN] Remove ball after 10 seconds for performance
			setTimeout(() => {
				const idx = activeBalls.indexOf(ballInfo);
				if (idx > -1) {
					physicsEngine.removeBody(body);
					scene.removeChild(ball);
					activeBalls.splice(idx, 1);
				}
			}, 10000);
		};

		const resetScene = () => {
			activeBalls.forEach(item => {
				physicsEngine.removeBody(item.body);
				scene.removeChild(item.mesh);
			});
			activeBalls.length = 0;
		};

		// [KO] 구슬 자동 생성 인터벌
		// [EN] Auto ball spawn interval
		setInterval(createBall, 150);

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
			pane.addBlade({
				view: 'text',
				label: 'Guide',
				value: 'Complex Geometry Physics!',
				parse: (v) => v,
				readonly: true
			});
			pane.addButton({ title: 'Reset Balls' }).on('click', () => resetScene());
		}
	});
};