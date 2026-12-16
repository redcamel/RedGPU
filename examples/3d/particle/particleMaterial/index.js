import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] ParticleMaterial & Color over Lifetime (1D LUT) 예제
 * [EN] ParticleMaterial & Color over Lifetime (1D LUT) example
 *
 * [KO] ParticleMaterial의 3종 블렌드 모드(Additive, Premultiplied, Alpha)와 64×1 DataTexture 1D LUT 기반 수명별 색상·알파 그라디언트 차이를 나란히 비교합니다.
 * [EN] Compares the 3 ParticleMaterial blend modes (Additive, Premultiplied, Alpha) side-by-side with 64×1 DataTexture 1D LUT Color over Lifetime gradients.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const COLOR_PRESETS = {
    'Fire to Smoke': [
        {time: 0.0, color: [0.0, 0.0, 0.0, 0.0]},
        {time: 0.12, color: [1.0, 0.72, 0.18, 0.35]},
        {time: 0.38, color: [0.45, 0.16, 0.06, 0.75]},
        {time: 0.68, color: [0.16, 0.18, 0.22, 0.65]},
        {time: 1.0, color: [0.0, 0.0, 0.0, 0.0]},
    ],
    Fire: [
        {time: 0.0, color: [0.0, 0.0, 0.0, 0.0]},
        {time: 0.15, color: [1.0, 0.82, 0.25, 1.0]},
        {time: 0.55, color: [1.0, 0.3, 0.04, 0.85]},
        {time: 1.0, color: [0.0, 0.0, 0.0, 0.0]},
    ],
    Plasma: [
        {time: 0.0, color: [0.0, 0.0, 0.0, 0.0]},
        {time: 0.2, color: [0.25, 0.75, 1.0, 1.0]},
        {time: 0.65, color: [0.65, 0.15, 1.0, 0.85]},
        {time: 1.0, color: [0.0, 0.0, 0.0, 0.0]},
    ],
    Aurora: [
        {time: 0.0, color: [0.0, 0.0, 0.0, 0.0]},
        {time: 0.3, color: [0.1, 0.95, 0.85, 0.9]},
        {time: 0.7, color: [0.3, 0.4, 1.0, 0.65]},
        {time: 1.0, color: [0.0, 0.0, 0.0, 0.0]},
    ],
    Rainbow: [
        {time: 0.0, color: [0.0, 0.0, 0.0, 0.0]},
        {time: 0.2, color: [1.0, 0.85, 0.1, 0.95]},
        {time: 0.45, color: [0.2, 0.95, 0.4, 0.9]},
        {time: 0.7, color: [0.2, 0.6, 1.0, 0.85]},
        {time: 1.0, color: [0.0, 0.0, 0.0, 0.0]},
    ],
};

const BLEND_COLUMNS = [
    {label: 'ADDITIVE', mode: RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE, x: -6},
    {label: 'PREMULTIPLIED', mode: RedGPU.Display.PARTICLE_BLEND_MODE.PREMULTIPLIED, x: 0},
    {label: 'ALPHA', mode: RedGPU.Display.PARTICLE_BLEND_MODE.ALPHA, x: 6},
];

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 19;
        controller.tilt = -12;
        controller.centerY = 3.5;

        const scene = new RedGPU.Display.Scene();
        scene.backgroundColor.setColorByHEX('#141a24');
        scene.useBackgroundColor = true;
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight());

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        const textures = {
            smoke_puff: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/particle/smoke_puff.png'),
            soft_glow: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/particle/soft_glow.png'),
            spark_star: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/particle/spark_star.png'),
            particle: new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/particle/particle.png'),
        };

        createReferenceBackdrop(redGPUContext, scene);
        const emitters = createBlendComparisonEmitters(redGPUContext, scene, textures.smoke_puff);
        const lutPreview = createLutPreviewOverlay();

        applyColorPreset(emitters, 'Fire to Smoke', lutPreview);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, emitters, textures, lutPreview);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createReferenceBackdrop = (redGPUContext, scene) => {
    // [KO] Additive 발광 누적과 Alpha/Premultiplied 차폐 효과를 비교하기 위한 무채색 체커보드 배경 패널
    // [EN] Neutral checkerboard backdrop panel to contrast Additive glow against Alpha/Premultiplied occlusion
    const checkerCanvas = document.createElement('canvas');
    checkerCanvas.width = 512;
    checkerCanvas.height = 256;
    const ctx = checkerCanvas.getContext('2d');
    const tile = 32;
    for (let y = 0; y < checkerCanvas.height; y += tile) {
        for (let x = 0; x < checkerCanvas.width; x += tile) {
            const isLight = ((x / tile) + (y / tile)) % 2 === 0;
            ctx.fillStyle = isLight ? '#4b5563' : '#262f3d';
            ctx.fillRect(x, y, tile, tile);
        }
    }

    const backdropTexture = new RedGPU.Resource.CanvasTexture(redGPUContext, checkerCanvas);
    const backdropMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, backdropTexture);

    const backdrop = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Plane(redGPUContext, 22, 10),
        backdropMaterial
    );
    backdrop.setPosition(0, 5, -4);
    scene.addChild(backdrop);
};

const createBlendComparisonEmitters = (redGPUContext, scene, initialTexture) => {
    const pedestalGeo = new RedGPU.Primitive.Cylinder(redGPUContext, 1.1, 1.3, 0.4, 24);
    const pedestalMat = new RedGPU.Material.PhongMaterial(redGPUContext, '#2b3445');

    // [KO] 3종 블렌드 모드(ADDITIVE, PREMULTIPLIED, ALPHA)를 나란히 배치
    // [EN] Place 3 emitters side-by-side for ADDITIVE, PREMULTIPLIED, and ALPHA blend modes
    return BLEND_COLUMNS.map(({label, mode, x}) => {
        const pedestal = new RedGPU.Display.Mesh(redGPUContext, pedestalGeo, pedestalMat);
        pedestal.setPosition(x, 0.2, 0);
        scene.addChild(pedestal);

        const textField = new RedGPU.Display.TextField3D(redGPUContext, label);
        textField.useBillboard = true;
        textField.worldSize = 0.65;
        textField.setPosition(x, -0.7, 1.8);
        scene.addChild(textField);

        const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxParticles: 4000});
        emitter.setPosition(x, 0.5, 0);
        emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
        emitter.shape.radius = 0.85;
        emitter.shape.angle = 16;
        emitter.shape.height = 0;
        emitter.shape.randomizeDirection = 0.14;

        emitter.emission.rate = 450;
        emitter.lifetimeRange = [1.8, 3.0];
        emitter.speedRange = [3.0, 5.2];
        emitter.startSizeRange = [0.7, 1.2];
        emitter.endSizeRange = [2.0, 3.0];
        emitter.gravity = [0, 1.5, 0];
        emitter.drag = 0.25;

        emitter.material.blendMode = mode;
        emitter.material.diffuseTexture = initialTexture;
        scene.addChild(emitter);

        return emitter;
    });
};

const createLutPreviewOverlay = () => {
    const wrapper = document.createElement('div');
    wrapper.className = 'lut-preview';

    const header = document.createElement('div');
    header.className = 'lut-preview-header';

    const title = document.createElement('span');
    title.textContent = 'Color over Lifetime (1D LUT)';

    const presetText = document.createElement('span');
    presetText.textContent = 'Fire to Smoke';

    const bar = document.createElement('div');
    bar.className = 'lut-preview-bar';

    header.append(title, presetText);
    wrapper.append(header, bar);
    document.body.appendChild(wrapper);

    return {presetText, bar};
};

const applyColorPreset = (emitters, presetName, lutPreview) => {
    lutPreview.presetText.textContent = presetName;
    if (presetName === 'Off') {
        emitters.forEach((emitter) => {
            emitter.colorOverLifetime.enabled = false;
        });
        lutPreview.bar.style.backgroundImage = 'none';
        return;
    }

    const stops = COLOR_PRESETS[presetName];
    if (!stops) return;

    emitters.forEach((emitter) => {
        emitter.colorOverLifetime.setGradient(stops);
    });

    const cssStops = stops.map(({time, color}) => {
        const red = Math.round(color[0] * 255);
        const green = Math.round(color[1] * 255);
        const blue = Math.round(color[2] * 255);
        const alpha = Math.max(0.15, color[3]).toFixed(2);
        return `rgba(${red}, ${green}, ${blue}, ${alpha}) ${(time * 100).toFixed(0)}%`;
    }).join(', ');
    lutPreview.bar.style.backgroundImage = `linear-gradient(90deg, ${cssStops})`;
};

const renderTestPane = (redGPUContext, emitters, textures, lutPreview) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                preset: 'Fire to Smoke',
                opacity: 1.0,
                texture: 'smoke_puff',
                rate: 450,
            };

            const materialFolder = pane.addFolder({title: 'ParticleMaterial & Color LUT', expanded: true});
            materialFolder.addBinding(state, 'preset', {
                options: {
                    'Fire to Smoke': 'Fire to Smoke',
                    Fire: 'Fire',
                    Plasma: 'Plasma',
                    Aurora: 'Aurora',
                    Rainbow: 'Rainbow',
                    Off: 'Off',
                }
            }).on('change', (ev) => {
                applyColorPreset(emitters, ev.value, lutPreview);
            });
            materialFolder.addBinding(state, 'opacity', {min: 0, max: 1, step: 0.05}).on('change', (ev) => {
                emitters.forEach((emitter) => {
                    emitter.material.opacity = ev.value;
                });
            });
            materialFolder.addBinding(state, 'texture', {
                options: {
                    smoke_puff: 'smoke_puff',
                    soft_glow: 'soft_glow',
                    spark_star: 'spark_star',
                    particle: 'particle',
                }
            }).on('change', (ev) => {
                const texture = textures[ev.value];
                emitters.forEach((emitter) => {
                    emitter.material.diffuseTexture = texture;
                });
            });

            const emissionFolder = pane.addFolder({title: 'Emission', expanded: true});
            emissionFolder.addBinding(state, 'rate', {min: 50, max: 2000, step: 50}).on('change', (ev) => {
                emitters.forEach((emitter) => {
                    emitter.emission.rate = ev.value;
                });
            });
            emissionFolder.addButton({title: 'Burst (500)'}).on('click', () => {
                emitters.forEach((emitter) => emitter.burst(500));
            });
            emissionFolder.addButton({title: 'Reset'}).on('click', () => {
                emitters.forEach((emitter) => emitter.reset());
            });
        }
    });
};
