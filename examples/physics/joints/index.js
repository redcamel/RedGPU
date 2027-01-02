import RedGPUExampleHelper from "@redgpu/example-helper";
import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

/**
 * [KO] Joints 예제
 * [EN] Joints example
 *
 * [KO] 물리 조인트(Joint)를 사용하여 물체를 연결하고 사슬 구조를 만드는 방법을 보여줍니다.
 * [EN] Demonstrates how to connect objects using physics joints and create a chain structure.
 */

RedGPU.init(
	canvas,
	async (redGPUContext) => {
		// [KO] 카메라 컨트롤러 설정
		// [EN] Set up camera controller
		const controller = new RedGPU.Camera.OrbitController(redGPUContext);
		controller.distance = 45;
		controller.tilt = -15;
		controller.centerY = 5;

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

        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#fff7eb', 80000);
		scene.lightManager.addDirectionalLight(directionalLight);

		// [KO] 1. 바닥 생성 (시인성을 위해 #666666 색상 적용)
		// [EN] 1. Create ground (Applied #666666 color for visibility)
		const ground = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Box(redGPUContext),
			createPBRMaterial('#5c6474', 0.05, 0.85)
		);
		ground.receiveShadow = true;
		ground.scaleX = 60;
		ground.scaleY = 1;
		ground.scaleZ = 60;
		ground.y = -0.5;
		scene.addChild(ground);
		physicsEngine.createBody(ground, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		const CHAIN_GROUP = 0x0001; 
		const chainCollisionFilter = (CHAIN_GROUP << 16) | (~CHAIN_GROUP & 0xFFFF);

        // [KO] 2. 고정 앵커 (천장에 고정된 지점)
        // [EN] 2. Fixed anchor (point fixed to the ceiling)
		const anchorMesh = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Box(redGPUContext),
            createPBRMaterial('#cc4444')
		);
		anchorMesh.castShadow = true;
		anchorMesh.receiveShadow = true;
		anchorMesh.y = 15;
		scene.addChild(anchorMesh);

		const anchorBody = physicsEngine.createBody(anchorMesh, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});
		anchorBody.nativeCollider.setCollisionGroups(chainCollisionFilter);

		const activeChain = [];
		let bigBallInfo = null;

		const createJointData = (a1, a2) => {
			const JD = RAPIER.JointData;
			// [KO] Rapier의 spherical 조인트를 사용하여 자유로운 회전을 구현합니다.
			// [EN] Use Rapier's spherical joint to implement free rotation.
			return JD.spherical(a1, a2);
		};

		const initChain = () => {
			const linkGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.4);
            const linkMat = createPBRMaterial('#888888', 0.75, 0.24);

			let prevBody = anchorBody;
			const numLinks = 8;
			const spacing = 1.0;

			for (let i = 0; i < numLinks; i++) {
				const linkMesh = new RedGPU.Display.Mesh(
					redGPUContext,
					linkGeo,
					linkMat
				);
				linkMesh.castShadow = true;
				linkMesh.receiveShadow = true;
				linkMesh.y = 15 - (i + 1) * spacing;
				scene.addChild(linkMesh);

				const currentBody = physicsEngine.createBody(linkMesh, {
					type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
					shape: RedGPU.Physics.PHYSICS_SHAPE.SPHERE,
					mass: 0.5,
					linearDamping: 0.01,
					angularDamping: 0.5
				});
				currentBody.nativeCollider.setCollisionGroups(chainCollisionFilter);

				const anchor1 = { x: 0, y: -spacing / 2, z: 0 };
				const anchor2 = { x: 0, y: spacing / 2, z: 0 };
				const jointData = createJointData(anchor1, anchor2);
				physicsEngine.nativeWorld.createImpulseJoint(jointData, prevBody.nativeBody, currentBody.nativeBody, true);

				activeChain.push({ mesh: linkMesh, body: currentBody });
				prevBody = currentBody;
			}

			// [KO] 사슬 끝에 매달릴 묵직한 공 생성
			// [EN] Create a heavy ball to hang at the end of the chain
			const bigBallMesh = new RedGPU.Display.Mesh(
				redGPUContext,
				new RedGPU.Primitive.Sphere(redGPUContext, 1.5),
                createPBRMaterial('#4466cc')
			);
			bigBallMesh.castShadow = true;
			bigBallMesh.receiveShadow = true;
			bigBallMesh.y = 15 - (numLinks + 1) * spacing - 0.5;
			scene.addChild(bigBallMesh);

			const bigBallBody = physicsEngine.createBody(bigBallMesh, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
				shape: RedGPU.Physics.PHYSICS_SHAPE.SPHERE,
				mass: 10.0,
				linearDamping: 0.01,
				angularDamping: 0.5
			});
			bigBallBody.nativeCollider.setCollisionGroups(chainCollisionFilter);

			const finalJointData = createJointData({ x: 0, y: -spacing / 2, z: 0 }, { x: 0, y: 1.0, z: 0 });
			physicsEngine.nativeWorld.createImpulseJoint(finalJointData, prevBody.nativeBody, bigBallBody.nativeBody, true);
			bigBallInfo = { mesh: bigBallMesh, body: bigBallBody };
		};

		const resetScene = () => {
			activeChain.forEach(item => {
				physicsEngine.removeBody(item.body);
				scene.removeChild(item.mesh);
			});
			activeChain.length = 0;
			if (bigBallInfo) {
				physicsEngine.removeBody(bigBallInfo.body);
				scene.removeChild(bigBallInfo.mesh);
				bigBallInfo = null;
			}
			initChain();
		};

		initChain();

		const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

		renderTestPane(redGPUContext, () => bigBallInfo?.body, resetScene);
	},
	(failReason) => {
		console.error('Initialization failed:', failReason);
	}
);

const renderTestPane = async (redGPUContext, getBigBallBody, resetScene) => {
	
	new RedGPUExampleHelper(redGPUContext, {
		gui: (pane) => {
			pane.addButton({ title: 'Push Ball!' }).on('click', () => {
				const body = getBigBallBody();
				if (body) {
					body.nativeBody.wakeUp();
					body.applyImpulse({ x: 150, y: 0, z: (Math.random() * 100) - 50 });
				}
			});

			pane.addButton({ title: 'Reset Chain' }).on('click', () => resetScene());
		}
	});
};
