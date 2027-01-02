import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";
import RedGPUExampleHelper from "@redgpu/example-helper";

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

/**
 * [KO] Physics Basic 예제
 * [EN] Physics Basic example
 *
 * [KO] 기본적인 물리 엔진 설정과 객체 상호작용을 보여줍니다.
 * [EN] Demonstrates basic physics engine setup and object interaction.
 */

RedGPU.init(
	canvas,
	async (redGPUContext) => {
		// [KO] 카메라 컨트롤러 설정: 현실적인 스케일에 맞춰 거리 조정
		// [EN] Set up camera controller: Adjust distance for realistic scale
		const controller = new RedGPU.Camera.OrbitController(redGPUContext);
		controller.distance = 20;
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

		// [KO] 물리 엔진(Rapier) 초기화: 기본 중력(-9.81) 사용
		// [EN] Initialize physics engine (Rapier): Using default gravity (-9.81)
		const physicsEngine = new RapierPhysics();
		await physicsEngine.init();
		scene.physicsEngine = physicsEngine;

		// [KO] 조명 설정
		// [EN] Lighting setup
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#fff7eb', 80000);
		scene.lightManager.addDirectionalLight(directionalLight);

		// [KO] 바닥 메시 생성 (20m x 20m) 및 정적 물리 바디 적용
		// [EN] Create ground mesh (20m x 20m) and apply static physics body
		const groundMesh = new RedGPU.Display.Mesh(
			redGPUContext,
			new RedGPU.Primitive.Ground(redGPUContext, 20, 20),
			createPBRMaterial('#5c6474', 0.05, 0.85)
		);
		groundMesh.receiveShadow = true;
		scene.addChild(groundMesh);
		physicsEngine.createBody(groundMesh, {
			type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC,
			shape: RedGPU.Physics.PHYSICS_SHAPE.BOX
		});

		const activeBoxes = [];
		let currentGravityY = -9.81;

        const studioPalette = ['#e07a5f', '#3d5a80', '#81b29a', '#f2cc8f', '#98c1d9', '#b56576'];
        const getRandomColor = () => studioPalette[Math.floor(Math.random() * studioPalette.length)];

		const createBox = (x, y, z, color = getRandomColor()) => {
			const boxMesh = new RedGPU.Display.Mesh(
				redGPUContext,
				new RedGPU.Primitive.Box(redGPUContext),
                createPBRMaterial(color)
			);
			boxMesh.castShadow = true;
			boxMesh.receiveShadow = true;
			boxMesh.x = x;
			boxMesh.y = y;
			boxMesh.z = z;
			boxMesh.rotationX = Math.random() * 360;
			boxMesh.rotationY = Math.random() * 360;
			scene.addChild(boxMesh);

			const body = physicsEngine.createBody(boxMesh, {
				type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC,
				shape: RedGPU.Physics.PHYSICS_SHAPE.BOX,
				mass: 1,
				restitution: 0.5
			});
			activeBoxes.push({ mesh: boxMesh, body });
		};

		// [KO] 초기 박스 스폰 로직
		// [EN] Initial box spawn logic
		const initBoxes = () => {
			const baseY = currentGravityY < 0 ? 8 : -8;
			for (let i = 0; i < 5; i++) {
				const y = baseY + (currentGravityY < 0 ? i * 2 : -i * 2);
				createBox(
					Math.random() * 4 - 2,
					y,
					Math.random() * 4 - 2
				);
			}
		};

		const resetScene = () => {
			activeBoxes.forEach(item => {
				physicsEngine.removeBody(item.body);
				scene.removeChild(item.mesh);
			});
			activeBoxes.length = 0;
			initBoxes();
		};

		initBoxes();

		const renderer = new RedGPU.Renderer();
		renderer.start(redGPUContext, (time) => {
		});

		renderTestPane(redGPUContext, physicsEngine, createBox, resetScene, (v) => currentGravityY = v);
	},
	(failReason) => {
		console.error('Initialization failed:', failReason);
	}
);

const renderTestPane = async (redGPUContext, physicsEngine, createBox, resetScene, updateGravityY) => {
	new RedGPUExampleHelper(redGPUContext, {
		gui: (pane) => {
			const folder = pane.addFolder({ title: 'Physics Settings' });
			const params = {
				gravityY: -9.81,
				addBox: () => {
					const y = params.gravityY < 0 ? 8 : -8;
					createBox(
						Math.random() * 4 - 2,
						y,
						Math.random() * 4 - 2
					);
				}
			};

			folder.addBinding(params, 'gravityY', {
				min: -30,
				max: 30
			}).on('change', (ev) => {
				physicsEngine.gravity = { x: 0, y: ev.value, z: 0 };
				updateGravityY(ev.value);
			});
			folder.addButton({ title: 'Add Box' }).on('click', () => params.addBox());
			folder.addButton({ title: 'Reset Scene' }).on('click', () => resetScene());
		}
	});
};
