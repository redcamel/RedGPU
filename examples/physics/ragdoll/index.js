import RedGPUExampleHelper from "@redgpu/example-helper";
import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";

const canvas = document.body.appendChild(document.createElement('canvas'));

/**
 * [KO] Ragdoll 예제
 * [EN] Ragdoll example
 *
 * [KO] 물리 엔진을 사용하여 래그돌(Ragdoll) 시뮬레이션을 구현하는 방법을 보여줍니다.
 * [EN] Demonstrates how to implement a ragdoll simulation using the physics engine.
 */

RedGPU.init(
	canvas,
	async (redGPUContext) => {
		// [KO] 카메라 설정: 캐릭터 낙하 액션을 관찰하기 위해 지면 근처로 설정
		// [EN] Camera setup: Set near the ground to observe character falling action
		const controller = new RedGPU.Camera.OrbitController(redGPUContext);
		controller.distance = 15;
		controller.tilt = -20;
		controller.centerY = 1.5;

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

		// [KO] 물리 엔진(Rapier) 초기화
		const physicsEngine = new RapierPhysics();
		await physicsEngine.init();
		scene.physicsEngine = physicsEngine;

        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#fff7eb', 80000));

		// [KO] 1. 바닥 생성 (시인성을 위해 밝은 회색 적용)
		// [EN] 1. Create ground (Applied light gray for visibility)
		const ground = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Box(redGPUContext),
			createPBRMaterial('#5c6474', 0.05, 0.85)
		);
		ground.receiveShadow = true;
		ground.scaleX = ground.scaleZ = 40;
		ground.scaleY = 1;
		ground.y = -0.5;
		scene.addChild(ground);
		physicsEngine.createBody(ground, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		const activeRagdolls = [];

        const studioPalette = ['#e07a5f', '#3d5a80', '#81b29a', '#f2cc8f', '#98c1d9', '#b56576'];
        const getRandomColor = () => studioPalette[Math.floor(Math.random() * studioPalette.length)];

		const createLimb = (geometry, x, y, z, sx, sy, sz, color) => {
            const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, createPBRMaterial(color));
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			mesh.x = x; mesh.y = y; mesh.z = z;
			mesh.scaleX = sx; mesh.scaleY = sy; mesh.scaleZ = sz;
			scene.addChild(mesh);

			const body = physicsEngine.createBody(mesh, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
				shape: geometry instanceof RedGPU.Primitive.Sphere ? RedGPU.Physics.PHYSICS_SHAPE.SPHERE : RedGPU.Physics.PHYSICS_SHAPE.BOX,
				mass: 1,
				linearDamping: 0.1,
				angularDamping: 0.1
			});
			return { mesh, body };
		};

		const spawnRagdoll = (offsetX, offsetZ) => {
            const color = getRandomColor();
			
			// [KO] 주요 신체 부위 생성 (실제 사람 비율에 근접하게 설정)
			// [EN] Create main body parts (Set close to real human proportions)
			const head = createLimb(new RedGPU.Primitive.Sphere(redGPUContext, 0.2), offsetX, 7.2, offsetZ, 1, 1, 1, color);
			const torso = createLimb(new RedGPU.Primitive.Box(redGPUContext), offsetX, 6.6, offsetZ, 0.6, 0.8, 0.3, color);
			const pelvis = createLimb(new RedGPU.Primitive.Box(redGPUContext), offsetX, 6.0, offsetZ, 0.5, 0.3, 0.3, color);

			const connect = (b1, b2, a1, a2) => {
				const jointData = physicsEngine.RAPIER.JointData.spherical(a1, a2);
				physicsEngine.nativeWorld.createImpulseJoint(jointData, b1.nativeBody, b2.nativeBody, true);
			};

            // [KO] 목(Neck) 및 허리(Waist) 연결
            // [EN] Connect neck and waist joints
			connect(torso.body, head.body, { x: 0, y: 0.45, z: 0 }, { x: 0, y: -0.25, z: 0 });
			connect(torso.body, pelvis.body, { x: 0, y: -0.45, z: 0 }, { x: 0, y: 0.2, z: 0 });

			const createArm = (side) => {
				const upper = createLimb(new RedGPU.Primitive.Box(redGPUContext), offsetX + (side * 0.55), 6.7, offsetZ, 0.2, 0.5, 0.2, color);
				const lower = createLimb(new RedGPU.Primitive.Box(redGPUContext), offsetX + (side * 0.55), 6.1, offsetZ, 0.15, 0.5, 0.15, color);
				connect(torso.body, upper.body, { x: side * 0.35, y: 0.3, z: 0 }, { x: 0, y: 0.3, z: 0 });
				connect(upper.body, lower.body, { x: 0, y: -0.3, z: 0 }, { x: 0, y: 0.3, z: 0 });
				return [upper, lower];
			};

			const createLeg = (side) => {
				const upper = createLimb(new RedGPU.Primitive.Box(redGPUContext), offsetX + (side * 0.2), 5.5, offsetZ, 0.2, 0.6, 0.2, color);
				const lower = createLimb(new RedGPU.Primitive.Box(redGPUContext), offsetX + (side * 0.2), 4.8, offsetZ, 0.15, 0.6, 0.15, color);
				connect(pelvis.body, upper.body, { x: side * 0.15, y: -0.15, z: 0 }, { x: 0, y: 0.35, z: 0 });
				connect(upper.body, lower.body, { x: 0, y: -0.35, z: 0 }, { x: 0, y: 0.35, z: 0 });
				return [upper, lower];
			};

			activeRagdolls.push([head, torso, pelvis, ...createArm(-1), ...createArm(1), ...createLeg(-1), ...createLeg(1)]);
		};

		spawnRagdoll(0, 0);

		const resetScene = () => {
			activeRagdolls.forEach(limbs => limbs.forEach(limb => {
				physicsEngine.removeBody(limb.body);
				scene.removeChild(limb.mesh);
			}));
			activeRagdolls.length = 0;
			spawnRagdoll(0, 0);
		};

		new RedGPU.Renderer().start(redGPUContext);
		renderTestPane(redGPUContext, spawnRagdoll, resetScene);
	},
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = async (redGPUContext, spawnRagdoll, resetScene) => {
	
	new RedGPUExampleHelper(redGPUContext, {
		gui: (pane) => {
			pane.addButton({ title: 'Spawn Ragdoll' }).on('click', () => spawnRagdoll((Math.random() * 10) - 5, (Math.random() * 10) - 5));
			pane.addButton({ title: 'Reset Scene' }).on('click', () => resetScene());
		}
	});
};
