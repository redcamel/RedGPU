import RedGPUExampleHelper from "@redgpu/example-helper";
import * as RedGPU from "redgpu";
import {RapierPhysics} from "redgpu/physics/rapier";

const canvas = document.body.appendChild(document.createElement('canvas'));

/**
 * [KO] Explosion 예제
 * [EN] Explosion example
 *
 * [KO] 폭발 효과를 시뮬레이션하여 주변의 물리 객체들에 힘을 가하는 방법을 보여줍니다.
 * [EN] Demonstrates how to simulate an explosion effect by applying force to surrounding physics objects.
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

		const physicsEngine = new RapierPhysics();
		await physicsEngine.init();
		scene.physicsEngine = physicsEngine;

        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#fff7eb', 80000));

		const activeBoxes = [];
		const boxGeo = new RedGPU.Primitive.Box(redGPUContext);

		const explodeAt = (point) => {
			const epicenter = { x: point[0], y: point[1], z: point[2] };
			const radius = 15, power = 60;

			physicsEngine.bodies.forEach(body => {
				if (body.nativeBody.isFixed()) return;
				const pos = body.position;
				const dx = pos[0] - epicenter.x, dy = pos[1] - epicenter.y, dz = pos[2] - epicenter.z;
				const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

				if (dist < radius && dist > 0) {
					const scalar = (1 - (dist / radius)) * power;
					body.applyImpulse({ x: (dx / dist) * scalar, y: (dy / dist) * scalar + (scalar * 0.5), z: (dz / dist) * scalar });
				}
			});
			createPile(10);
		};

        const studioPalette = ['#e07a5f', '#3d5a80', '#81b29a', '#f2cc8f', '#98c1d9', '#b56576'];
        const getRandomColor = () => studioPalette[Math.floor(Math.random() * studioPalette.length)];

		const createPile = (spawnY = 1) => {
			if (activeBoxes.length > 1000) {
				for (let i = 0; i < 100; i++) {
					const item = activeBoxes.shift();
					physicsEngine.removeBody(item.body);
					scene.removeChild(item.mesh);
				}
			}

			for (let i = 0; i < 100; i++) {
                const mesh = new RedGPU.Display.Mesh(redGPUContext, boxGeo, createPBRMaterial(getRandomColor()));
				mesh.castShadow = true;
				mesh.receiveShadow = true;
				mesh.setPosition((Math.random() * 8) - 4, spawnY + (i * 0.6), (Math.random() * 8) - 4);
				mesh.setScale(0.5);
				scene.addChild(mesh);

				const body = physicsEngine.createBody(mesh, { type: RedGPU.Physics.PHYSICS_BODY_TYPE.DYNAMIC, shape: RedGPU.Physics.PHYSICS_SHAPE.BOX, mass: 1, friction: 0.5, restitution: 0.2 });
				activeBoxes.push({ mesh, body });
				mesh.addListener('click', (e) => explodeAt(e.point));
			}
		};

		const ground = new RedGPU.Display.Mesh(redGPUContext, new RedGPU.Primitive.Box(redGPUContext), createPBRMaterial('#5c6474', 0.05, 0.85));
		ground.receiveShadow = true;
		ground.setScale(60, 1, 60);
		ground.y = -0.5;
		scene.addChild(ground);
		physicsEngine.createBody(ground, { type: RedGPU.Physics.PHYSICS_BODY_TYPE.STATIC, shape: RedGPU.Physics.PHYSICS_SHAPE.BOX });
		ground.addListener('click', (e) => explodeAt(e.point));

		createPile();
		new RedGPU.Renderer().start(redGPUContext);
		renderTestPane(redGPUContext, activeBoxes);
	},
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = async (redGPUContext, activeBoxes) => {
	new RedGPUExampleHelper(redGPUContext, {
		gui: (pane) => {
			pane.addBlade({ view: 'text', label: 'Interaction', value: 'Click to EXPLODE & SPAWN!', parse: (v) => v, readonly: true });
            pane.addBinding(activeBoxes, 'length', {readonly: true, interval: 100});
		}
	});
};