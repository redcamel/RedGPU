import * as RedGPU from "../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] 파티클 이미터 형상(Shape 8종) 예제
 * [EN] Particle emitter shapes (8 built-in shapes) example
 *
 * [KO] Point, Box, Sphere, Hemisphere, Cone, Circle/Ring, Cylinder, MeshSurface(CDF) 8종 내장 방출 형상의 균등 분포를 시연합니다.
 * [EN] Demonstrates uniform GPU sampling across all 8 built-in emitter shapes: Point, Box, Sphere, Hemisphere, Cone, Circle/Ring, Cylinder, and MeshSurface (CDF).
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 14;
        controller.tilt = -25;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/2k/the_sky_is_on_fire_2k.hdr'
        );
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.grid = true;

        const emitter = createShapeEmitter(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, emitter);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createShapeEmitter = (redGPUContext, scene) => {
    const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxParticles: 15000});
    emitter.emission.rate = 1800;
    emitter.lifetimeRange = [1.0, 2.0];
    emitter.speedRange = [1.2, 2.6];
    emitter.startSizeRange = [0.16, 0.3];
    emitter.endSizeRange = [0.02, 0.06];
    emitter.gravity = [0, 0, 0];
    emitter.drag = 0.35;

    emitter.colorOverLifetime.setGradient([
        {time: 0.0, color: [1.0, 1.0, 1.0, 1.0]},
        {time: 0.2, color: [0.55, 0.9, 1.0, 0.45]},
        {time: 0.5, color: [0.2, 0.45, 1.0, 0.08]},
        {time: 0.85, color: [0.1, 0.2, 0.8, 0.0]},
        {time: 1.0, color: [0.05, 0.1, 0.5, 0.0]},
    ]);

    emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
    emitter.shape.innerRadius = 1.2;
    emitter.shape.boxSize = [5, 5, 5];
    emitter.shape.setSourceGeometry(new RedGPU.Primitive.Torus(redGPUContext, 3.0, 0.8, 24, 36));
    emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/particle/particle2.png');

    scene.addChild(emitter);
    return emitter;
};

const renderTestPane = (redGPUContext, emitter) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                sourceMesh: 'Torus',
                boxSize: 5.0,
                speedMin: emitter.speedRange[0],
                speedMax: emitter.speedRange[1],
                gravityY: emitter.gravity[1],
                lifeMin: emitter.lifetimeRange[0],
                lifeMax: emitter.lifetimeRange[1],
                startSizeMax: emitter.startSizeRange[1],
                endSizeMax: emitter.endSizeRange[1],
                texture: '../../../assets/particle/particle2.png',
                geometry: 'Box',
            };

            const shapeFolder = pane.addFolder({title: 'Emitter Shape (8 Types)', expanded: true});
            const shapeTypeBinding = shapeFolder.addBinding(emitter.shape, 'type', {
                options: RedGPU.Display.PARTICLE_SHAPE_TYPE,
            });
            const radiusBinding = shapeFolder.addBinding(emitter.shape, 'radius', {min: 0.2, max: 8, step: 0.1});
            const innerRadiusBinding = shapeFolder.addBinding(emitter.shape, 'innerRadius', {
                min: 0,
                max: 8,
                step: 0.1
            });
            const angleBinding = shapeFolder.addBinding(emitter.shape, 'angle', {min: 0, max: 89, step: 1});
            const heightBinding = shapeFolder.addBinding(emitter.shape, 'height', {min: 0, max: 10, step: 0.1});
            const boxSizeBinding = shapeFolder.addBinding(state, 'boxSize', {
                min: 0.5,
                max: 12,
                step: 0.5
            }).on('change', (ev) => {
                emitter.shape.boxSize = [ev.value, ev.value, ev.value];
            });
            const shellBinding = shapeFolder.addBinding(emitter.shape, 'emitFromShell');
            const sourceMeshBinding = shapeFolder.addBinding(state, 'sourceMesh', {
                options: {Torus: 'Torus', Sphere: 'Sphere', Box: 'Box'},
            }).on('change', (ev) => {
                if (ev.value === 'Torus') {
                    emitter.shape.setSourceGeometry(new RedGPU.Primitive.Torus(redGPUContext, 3.0, 0.8, 24, 36));
                } else if (ev.value === 'Sphere') {
                    emitter.shape.setSourceGeometry(new RedGPU.Primitive.Sphere(redGPUContext, 3.2, 24, 24));
                } else {
                    emitter.shape.setSourceGeometry(new RedGPU.Primitive.Box(redGPUContext, 4.5, 4.5, 4.5));
                }
            });
            shapeFolder.addBinding(emitter.shape, 'randomizeDirection', {min: 0, max: 1, step: 0.05});

            const updateShapeControls = (type) => {
                const SHAPE_TYPE = RedGPU.Display.PARTICLE_SHAPE_TYPE;
                radiusBinding.hidden = !(
                    type === SHAPE_TYPE.SPHERE ||
                    type === SHAPE_TYPE.HEMISPHERE ||
                    type === SHAPE_TYPE.CONE ||
                    type === SHAPE_TYPE.CIRCLE ||
                    type === SHAPE_TYPE.CYLINDER
                );
                innerRadiusBinding.hidden = type !== SHAPE_TYPE.CIRCLE;
                angleBinding.hidden = type !== SHAPE_TYPE.CONE;
                heightBinding.hidden = !(type === SHAPE_TYPE.CONE || type === SHAPE_TYPE.CYLINDER);
                boxSizeBinding.hidden = type !== SHAPE_TYPE.BOX;
                shellBinding.hidden = !(
                    type === SHAPE_TYPE.SPHERE ||
                    type === SHAPE_TYPE.HEMISPHERE ||
                    type === SHAPE_TYPE.CONE ||
                    type === SHAPE_TYPE.CIRCLE ||
                    type === SHAPE_TYPE.CYLINDER
                );
                sourceMeshBinding.hidden = type !== SHAPE_TYPE.MESH;
            };
            updateShapeControls(emitter.shape.type);
            shapeTypeBinding.on('change', (ev) => {
                updateShapeControls(ev.value);
                emitter.reset();
            });

            const emissionFolder = pane.addFolder({title: 'Emission', expanded: true});
            emissionFolder.addBinding(emitter.emission, 'rate', {min: 100, max: 8000, step: 100});
            emissionFolder.addBinding(emitter.emission, 'duration', {min: 0.5, max: 15, step: 0.5});
            emissionFolder.addBinding(emitter.emission, 'loop');
            emissionFolder.addButton({title: 'Burst (1500)'}).on('click', () => emitter.burst(1500));
            emissionFolder.addButton({title: 'Reset'}).on('click', () => emitter.reset());

            const physicsFolder = pane.addFolder({title: 'Physics & Lifecycle', expanded: false});
            physicsFolder.addBinding(state, 'gravityY', {min: -15, max: 15, step: 0.1}).on('change', (ev) => {
                emitter.gravity = [0, ev.value, 0];
            });
            physicsFolder.addBinding(emitter, 'drag', {min: 0, max: 5, step: 0.05});
            physicsFolder.addBinding(state, 'speedMin', {min: 0, max: 15, step: 0.05}).on('change', () => {
                emitter.speedRange = [state.speedMin, Math.max(state.speedMax, state.speedMin)];
            });
            physicsFolder.addBinding(state, 'speedMax', {min: 0, max: 15, step: 0.05}).on('change', () => {
                emitter.speedRange = [Math.min(state.speedMin, state.speedMax), state.speedMax];
            });
            physicsFolder.addBinding(state, 'lifeMin', {min: 0.1, max: 10, step: 0.1}).on('change', () => {
                emitter.lifetimeRange = [state.lifeMin, Math.max(state.lifeMax, state.lifeMin)];
            });
            physicsFolder.addBinding(state, 'lifeMax', {min: 0.1, max: 10, step: 0.1}).on('change', () => {
                emitter.lifetimeRange = [Math.min(state.lifeMin, state.lifeMax), state.lifeMax];
            });
            physicsFolder.addBinding(state, 'startSizeMax', {min: 0.05, max: 2, step: 0.02}).on('change', (ev) => {
                emitter.startSizeRange = [ev.value * 0.45, ev.value];
            });
            physicsFolder.addBinding(state, 'endSizeMax', {min: 0, max: 2, step: 0.02}).on('change', (ev) => {
                emitter.endSizeRange = [0, ev.value];
            });
            physicsFolder.addBinding(emitter, 'startAlpha', {min: 0, max: 1, step: 0.05});
            physicsFolder.addBinding(emitter, 'endAlpha', {min: 0, max: 1, step: 0.05});

            const renderFolder = pane.addFolder({title: 'Render & Core', expanded: false});
            renderFolder.addBinding(emitter, 'maxParticles', {min: 500, max: 50000, step: 500});
            renderFolder.addBinding(emitter, 'simulationSpace', {
                options: {
                    world: RedGPU.Display.PARTICLE_SIMULATION_SPACE.WORLD,
                    local: RedGPU.Display.PARTICLE_SIMULATION_SPACE.LOCAL,
                }
            });
            const renderModeBinding = renderFolder.addBinding(emitter, 'renderMode', {
                options: {
                    billboard: RedGPU.Display.PARTICLE_RENDER_MODE.BILLBOARD,
                    mesh: RedGPU.Display.PARTICLE_RENDER_MODE.MESH,
                }
            });
            emitter.geometry = new RedGPU.Primitive.Box(redGPUContext);
            const geometryBinding = renderFolder.addBinding(state, 'geometry', {
                options: {Box: 'Box', Sphere: 'Sphere', Plane: 'Plane'}
            });
            geometryBinding.hidden = emitter.renderMode !== RedGPU.Display.PARTICLE_RENDER_MODE.MESH;
            geometryBinding.on('change', (ev) => {
                emitter.geometry = new RedGPU.Primitive[ev.value](redGPUContext);
            });
            renderModeBinding.on('change', (ev) => {
                geometryBinding.hidden = ev.value !== RedGPU.Display.PARTICLE_RENDER_MODE.MESH;
            });
            const texturePreviewFrame = document.createElement('div');
            texturePreviewFrame.className = 'texture-preview-frame';
            const texturePreviewImg = document.createElement('img');
            texturePreviewImg.className = 'texture-preview-img';
            texturePreviewImg.src = state.texture;
            texturePreviewFrame.appendChild(texturePreviewImg);

            renderFolder.addBinding(emitter.material, 'blendMode', {
                options: RedGPU.Display.PARTICLE_BLEND_MODE,
            });
            renderFolder.addBinding(state, 'texture', {
                options: {
                    particle2: '../../../assets/particle/particle2.png',
                    particle: '../../../assets/particle/particle.png',
                }
            }).on('change', (ev) => {
                texturePreviewImg.src = ev.value;
                emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, ev.value);
            });
            renderFolder.element.querySelector('.tp-fldv_c')?.appendChild(texturePreviewFrame);
        }
    });
};
