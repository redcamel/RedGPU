import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";
import RedGPUExampleHelper from "@redgpu/example-helper";

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

/**
 * [KO] Revolute Joint 예제
 * [EN] Revolute Joint example
 *
 * [KO] 회전 조인트와 모터를 사용하여 풍차를 시뮬레이션하는 예제입니다.
 * [EN] Example of simulating a windmill using revolute joints and motors.
 */

RedGPU.init(
	canvas,
	async (redGPUContext) => {
		// [KO] 카메라 컨트롤러 설정
		// [EN] Set up camera controller
		const controller = new RedGPU.Camera.OrbitController(redGPUContext);
		controller.distance = 15;
		controller.tilt = -25;
		controller.centerY = 3;

		const scene = new RedGPU.Display.Scene();

		// [KO] 3D 뷰 생성 및 설정 (그리드 활성화)
		// [EN] Create and configure 3D view (Grid enabled)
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

		const RAPIER = physicsEngine.RAPIER;

		// [KO] 조명 설정
		// [EN] Lighting setup
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#fff7eb', 80000);
		scene.lightManager.addDirectionalLight(directionalLight);

		// [KO] 1. 바닥 생성 (40m x 40m)
		// [EN] 1. Create ground (40m x 40m)
		const ground = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Box(redGPUContext),
			createPBRMaterial('#5c6474', 0.05, 0.85)
		);
		ground.receiveShadow = true;
		ground.y = -0.5;
		ground.scaleX = 40;
		ground.scaleY = 1;
		ground.scaleZ = 40;
		scene.addChild(ground);
		physicsEngine.createBody(ground, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		// [KO] 2. 풍차 기둥 생성
		// [EN] 2. Create windmill pillar
		const pillar = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Box(redGPUContext),
            createPBRMaterial('#888888', 0.75, 0.24)
		);
		pillar.castShadow = true;
		pillar.receiveShadow = true;
		pillar.y = 2.5;
		pillar.scaleX = 0.4;
		pillar.scaleY = 5;
		pillar.scaleZ = 0.4;
		scene.addChild(pillar);
		
		// [KO] pillarBody 변수를 캡처하여 이후 조인트 생성에 사용합니다.
		// [EN] Capture the pillarBody variable for use in joint creation later.
		const pillarBody = physicsEngine.createBody(pillar, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		// [KO] 3. 프로펠러 뭉치 생성 (회전할 동적 객체)
		// [EN] 3. Create propeller group (Dynamic object to rotate)
		const propellerGroup = new RedGPU.Display.Mesh(
			redGPUContext,
			null,
			null
		);
		propellerGroup.castShadow = true;
		propellerGroup.receiveShadow = true;
		propellerGroup.y = 4.5;
		propellerGroup.z = 0.4;
		scene.addChild(propellerGroup);

		const hub = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Cylinder(redGPUContext, 0.3, 0.3, 0.4),
            createPBRMaterial('#d4d4d8')
		);
		hub.castShadow = true;
		hub.receiveShadow = true;
		hub.rotationX = 90;
		propellerGroup.addChild(hub);

		for (let i = 0; i < 4; i++) {
			const blade = new RedGPU.Display.Mesh(
				redGPUContext,
				new RedGPU.Primitive.Box(redGPUContext),
                createPBRMaterial('#d4a538', 0.75, 0.24)
			);
			blade.castShadow = true;
			blade.receiveShadow = true;
			blade.scaleX = 4.0;
			blade.scaleY = 0.3;
			blade.scaleZ = 0.05;
			const angleRad = (i * 90) * (Math.PI / 180);
			blade.x = Math.cos(angleRad) * 2.0;
			blade.y = Math.sin(angleRad) * 2.0;
			blade.rotationZ = i * 90;
			propellerGroup.addChild(blade);
		}

		// [KO] 프로펠러 물리 바디 생성 및 저항(Damping) 설정
		// [EN] Create propeller physics body and configure damping
		const fanBody = physicsEngine.createBody(propellerGroup, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
			mass: 5,
			// [KO] linearDamping: 이동 저항 (공기 저항과 유사, 직선 운동을 서서히 멈추게 함)
			// [EN] linearDamping: Positional resistance (Similar to air resistance, slows down linear movement)
			linearDamping: 0.1,
			// [KO] angularDamping: 회전 저항 (축의 마찰과 유사, 회전 운동을 서서히 멈추게 함)
			// [EN] angularDamping: Rotational resistance (Similar to axle friction, slows down spinning)
			angularDamping: 0.1
		});

		// [KO] 회전 조인트(Revolute Joint) 생성: 특정 축(Z)을 기준으로 회전하는 관절
		// [EN] Create Revolute Joint: A joint that rotates around a specific axis (Z)
		const jointData = RAPIER.JointData.revolute(
			{ x: 0, y: 2.0, z: 0.4 }, 
			{ x: 0, y: 0, z: 0 },     
			{ x: 0, y: 0, z: 1 }      
		);
		const joint = physicsEngine.nativeWorld.createImpulseJoint(jointData, pillarBody.nativeBody, fanBody.nativeBody, true);

		joint.configureMotorVelocity(3.0, 500.0);

        // [KO] 4. 상호작용용 낙하 공
        // [EN] 4. Interactive falling ball
		const activeBalls = [];
		const createBall = () => {
			const ball = new RedGPU.Display.Mesh(
				redGPUContext,
				new RedGPU.Primitive.Sphere(redGPUContext, 0.25),
                createPBRMaterial('#cccccc', 0.75, 0.24)
			);
			ball.castShadow = true;
			ball.receiveShadow = true;
			ball.x = (Math.random() * 4) - 2;
			ball.y = 10;
			ball.z = 0.4;
			scene.addChild(ball);
			const body = physicsEngine.createBody(ball, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
				shape: RedGPU.Physics.PHYSICS_SHAPE.SPHERE,
				mass: 1,
				restitution: 0.5
			});
			body.velocity = { x: 0, y: -5, z: 0 };
			activeBalls.push({ mesh: ball, body });
			
			setTimeout(() => {
				const idx = activeBalls.findIndex(v => v.body === body);
				if (idx > -1) {
					physicsEngine.removeBody(body);
					scene.removeChild(ball);
					activeBalls.splice(idx, 1);
				}
			}, 8000);
		};

		const resetScene = () => {
			activeBalls.forEach(v => {
				physicsEngine.removeBody(v.body);
				scene.removeChild(v.mesh);
			});
			activeBalls.length = 0;
		};

		setInterval(createBall, 800);

		const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

		renderTestPane(redGPUContext, joint, resetScene);
	},
	(failReason) => {
		console.error('Initialization failed:', failReason);
	}
);

const renderTestPane = (redGPUContext, joint, resetScene) => {
	new RedGPUExampleHelper(redGPUContext, {
		gui: (pane) => {
			const params = {
				motorVelocity: 3.0
			};

			pane.addBinding(params, 'motorVelocity', {
				min: -15,
				max: 15
			}).on('change', (ev) => {
				// [KO] 실시간으로 모터 속도 변경 (최대 힘은 500 유지)
				// [EN] Change motor velocity in real-time (Maintain max force at 500)
				joint.configureMotorVelocity(ev.value, 500.0);
			});

			pane.addButton({ title: 'Reset Balls' }).on('click', () => resetScene());
		}
	});
};