import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Indirect Draw 전체 객체 통합 검증 예제
 * [EN] Indirect Draw Full Object-Type Integration Test Example
 *
 * [KO] GPU Indirect Draw 파이프라인에서 RedGPU의 모든 3D 디스플레이 객체(Mesh[Color/Phong/PBR], InstancingMesh, GLTF, Line3D, Sprite3D, SpriteSheet3D, TextField3D, ParticleEmitter, RibbonTrail, Group3D)가 하나의 씬에서 정상 렌더링되는지 통합 검증합니다.
 * [EN] Verifies that all RedGPU 3D display object types (Mesh[Color/Phong/PBR], InstancingMesh, GLTF, Line3D, Sprite3D, SpriteSheet3D, TextField3D, ParticleEmitter, RibbonTrail, Group3D) render cleanly together in the GPU Indirect Draw pipeline.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 16.5;
        controller.tilt = -18;
        controller.centerY = 1.6;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.direction = [-0.6, -1.0, -0.8];
        directionalLight.intensity = 1.6;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.88;
        redGPUContext.addView(view);

        // [KO] 다크 매트 PBR 무대 바닥
        // [EN] Dark matte PBR studio floor
        const floorMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        floorMat.baseColorFactor = [0.09, 0.10, 0.13, 1.0];
        floorMat.metallicFactor = 0.12;
        floorMat.roughnessFactor = 0.78;
        const floor = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Ground(redGPUContext, 30, 30),
            floorMat
        );
        scene.addChild(floor);

        // [KO] 모든 3D 디스플레이 객체 타입별 Group3D 분리
        // [EN] Separate Group3D containers for every 3D display object type
        const gltfGroup = new RedGPU.Display.Group3D(redGPUContext);
        const meshGroup = new RedGPU.Display.Group3D(redGPUContext);
        const instancingGroup = new RedGPU.Display.Group3D(redGPUContext);
        const lineGroup = new RedGPU.Display.Group3D(redGPUContext);
        const spriteGroup = new RedGPU.Display.Group3D(redGPUContext);
        const textGroup = new RedGPU.Display.Group3D(redGPUContext);
        const particleGroup = new RedGPU.Display.Group3D(redGPUContext);
        const ribbonGroup = new RedGPU.Display.Group3D(redGPUContext);

        [gltfGroup, meshGroup, instancingGroup, lineGroup, spriteGroup, textGroup, particleGroup, ribbonGroup]
            .forEach((g) => scene.addChild(g));

        const gltfItems = [
            {
                url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BoxVertexColors/glTF-Binary/BoxVertexColors.glb',
                position: [-5.6, 0.55, 2.8],
            },
            {
                url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CesiumMan/glTF-Draco/CesiumMan.gltf',
                position: [-2.0, 0, 2.8],
            },
            {
                url: 'https://redcamel.github.io/RedGL2/asset/glTF/breakDance/scene.gltf',
                position: [1.4, 0, 2.8],
                scale: 0.001,
            },
            {
                url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CesiumMilkTruck/glTF-Draco/CesiumMilkTruck.gltf',
                position: [5.5, 0, 2.8],
            },
        ];

        loadGLTFItems(redGPUContext, gltfGroup, gltfItems);
        const {colorBox, phongSphere, pbrKnot} = createStandardMeshes(redGPUContext, meshGroup);
        const instancingMesh = createInstancingArc(redGPUContext, instancingGroup);
        createLine3DArch(redGPUContext, lineGroup);
        createSprites(redGPUContext, spriteGroup);
        createHeaderLabel(redGPUContext, textGroup);
        const particleCore = createParticleAndRibbon(redGPUContext, particleGroup, ribbonGroup);

        const stats = {
            num3DObjects: 0,
            numDrawCalls: 0,
            numTriangles: 0,
        };

        let prevTime = 0;
        let elapsed = 0;
        let statsAcc = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;
            elapsed += dt;

            colorBox.rotationY += dt * 22;
            phongSphere.rotationY -= dt * 18;
            pbrKnot.rotationY += dt * 26;
            instancingMesh.rotationY = Math.sin(elapsed * 0.4) * 8;

            particleCore.setPosition(
                Math.sin(elapsed * 1.45) * 5.2,
                3.6 + Math.cos(elapsed * 2.1) * 0.5,
                Math.cos(elapsed * 1.45) * 1.5
            );

            statsAcc += dt;
            if (statsAcc >= 0.25) {
                statsAcc = 0;
                const r = view.renderViewStateData.renderResults;
                stats.num3DObjects = r.num3DObjects;
                stats.numDrawCalls = r.numDrawCalls;
                stats.numTriangles = r.numTriangles;
            }
        });

        renderTestPane(
            redGPUContext,
            {gltfGroup, meshGroup, instancingGroup, lineGroup, spriteGroup, textGroup, particleGroup, ribbonGroup},
            stats
        );
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createStandardMeshes = (redGPUContext, parent) => {
    // ColorMaterial Mesh
    const colorBox = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 1.6, 1.6, 1.6),
        new RedGPU.Material.ColorMaterial(redGPUContext, '#e07a5f')
    );
    colorBox.setPosition(-6.2, 0.85, -1.8);
    parent.addChild(colorBox);

    // PhongMaterial Mesh
    const phongSphere = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.95, 36, 24),
        new RedGPU.Material.PhongMaterial(redGPUContext, '#3b82f6')
    );
    phongSphere.setPosition(-3.4, 0.95, -1.8);
    parent.addChild(phongSphere);

    // PBRMaterial Mesh
    const pbrMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    pbrMat.baseColorFactor = [0.92, 0.74, 0.32, 1.0];
    pbrMat.metallicFactor = 0.82;
    pbrMat.roughnessFactor = 0.22;
    const pbrKnot = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.TorusKnot(redGPUContext, 0.65, 0.22, 96, 32),
        pbrMat
    );
    pbrKnot.setPosition(-0.5, 1.1, -1.8);
    parent.addChild(pbrKnot);

    return {colorBox, phongSphere, pbrKnot};
};

const createInstancingArc = (redGPUContext, parent) => {
    const count = 16;
    const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
    mat.baseColorFactor = [0.22, 0.74, 0.97, 1.0];
    mat.metallicFactor = 0.75;
    mat.roughnessFactor = 0.24;

    const geo = new RedGPU.Primitive.Box(redGPUContext, 0.55, 0.55, 0.55);
    const instancingMesh = new RedGPU.Display.InstancingMesh(redGPUContext, count, count, geo, mat);

    for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const angle = -Math.PI * 0.78 + t * Math.PI * 0.56;
        const radius = 8.4;
        const child = instancingMesh.instanceChildren[i];
        child.setPosition(
            Math.cos(angle) * radius,
            0.55 + Math.sin(t * Math.PI) * 1.4,
            Math.sin(angle) * radius * 0.62 - 0.8
        );
        child.rotationY = -angle * (180 / Math.PI);
        child.rotationX = 25;
    }

    parent.addChild(instancingMesh);
    return instancingMesh;
};

const createLine3DArch = (redGPUContext, parent) => {
    const line = new RedGPU.Display.Line3D(redGPUContext, RedGPU.Display.LINE_TYPE.CATMULL_ROM, '#38bdf8');
    const segments = 12;
    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = -7.2 + t * 14.4;
        const y = 0.6 + Math.sin(t * Math.PI) * 4.0;
        const z = -4.2 + Math.cos(t * Math.PI * 2) * 0.6;
        line.addPoint(x, y, z, i % 2 === 0 ? '#38bdf8' : '#a855f7');
    }
    parent.addChild(line);
};

const createSprites = (redGPUContext, parent) => {
    const sprite3D = new RedGPU.Display.Sprite3D(
        redGPUContext,
        new RedGPU.Material.BitmapMaterial(
            redGPUContext,
            new RedGPU.Resource.BitmapTexture(redGPUContext, '../../assets/2d/crystal_badge.webp')
        )
    );
    sprite3D.worldSize = 1.5;
    sprite3D.setPosition(2.4, 1.15, -1.8);
    parent.addChild(sprite3D);

    const spriteSheetInfo = new RedGPU.Display.SpriteSheetInfo(
        redGPUContext,
        '../../assets/spriteSheet/spriteSheet.png',
        5, 3, {frameRate: 24}
    );
    const spriteSheet = new RedGPU.Display.SpriteSheet3D(redGPUContext, spriteSheetInfo);
    spriteSheet.worldSize = 1.5;
    spriteSheet.setPosition(5.0, 1.15, -1.8);
    parent.addChild(spriteSheet);
};

const createHeaderLabel = (redGPUContext, parent) => {
    const textField3D = new RedGPU.Display.TextField3D(
        redGPUContext,
        '<b style="color:#ffffff">GPU Indirect Draw Test</b><br/><span style="font-size:0.70em;color:rgba(255,255,255,0.68)">Mesh · Instancing · GLTF · Line3D · Sprite · Text · Particle · Ribbon</span>'
    );
    textField3D.fontFamily = 'sans-serif';
    textField3D.fontSize = 19;
    textField3D.background = 'transparent';
    textField3D.usePixelSize = true;
    textField3D.setPosition(0, 5.4, -2.4);
    parent.addChild(textField3D);
};

const createParticleAndRibbon = (redGPUContext, particleParent, ribbonParent) => {
    const coreMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    coreMat.baseColorFactor = [0.98, 0.78, 0.28, 1.0];
    coreMat.metallicFactor = 0.85;
    coreMat.roughnessFactor = 0.2;

    const particleCore = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.24, 24, 16),
        coreMat
    );
    particleParent.addChild(particleCore);

    const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {
        maxParticles: 2000,
    });
    emitter.emission.rate = 200;
    emitter.lifetimeRange = [1.0, 2.0];
    emitter.speedRange = [1.0, 3.0];
    emitter.startSizeRange = [0.28, 0.62];
    emitter.endSizeRange = [0.0, 0.1];
    emitter.gravity = [0, -2.5, 0];
    emitter.drag = 0.3;
    emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(
        redGPUContext,
        '../../assets/particle/particle2.png'
    );
    emitter.material.blendColorState.dstFactor = RedGPU.GPU_BLEND_FACTOR.ONE;
    particleCore.addChild(emitter);

    const trail = new RedGPU.Display.RibbonTrail(redGPUContext, 96);
    trail.target = particleCore;
    trail.lifetime = 0.75;
    trail.startWidth = 0.42;
    trail.endWidth = 0.0;
    trail.minVertexDistance = 0.06;
    trail.colorOverLifetime.setGradient([
        {time: 0.0, color: [0.22, 0.74, 0.97, 0.9]},
        {time: 0.5, color: [0.98, 0.78, 0.28, 0.6]},
        {time: 1.0, color: [0.98, 0.44, 0.44, 0.0]},
    ]);
    ribbonParent.addChild(trail);

    return particleCore;
};

const loadGLTFItems = (redGPUContext, parent, items) => {
    items.forEach(({url, position, scale}) => {
        new RedGPU.GLTFLoader(redGPUContext, url, (result) => {
            const mesh = result.resultMesh;
            if (scale !== undefined) mesh.setScale(scale);
            mesh.setPosition(position[0], position[1], position[2]);
            parent.addChild(mesh);
        });
    });
};

const renderTestPane = (redGPUContext, groups, stats) => {
    const visibility = {
        gltf: true,
        meshes: true,
        instancing: true,
        line3D: true,
        sprites: true,
        textField3D: true,
        particles: true,
        ribbonTrail: true,
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const fVis = pane.addFolder({title: 'All Display Types', expanded: true});
            fVis.addBinding(visibility, 'gltf').on('change', (ev) => {
                groups.gltfGroup.visible = ev.value;
            });
            fVis.addBinding(visibility, 'meshes').on('change', (ev) => {
                groups.meshGroup.visible = ev.value;
            });
            fVis.addBinding(visibility, 'instancing').on('change', (ev) => {
                groups.instancingGroup.visible = ev.value;
            });
            fVis.addBinding(visibility, 'line3D').on('change', (ev) => {
                groups.lineGroup.visible = ev.value;
            });
            fVis.addBinding(visibility, 'sprites').on('change', (ev) => {
                groups.spriteGroup.visible = ev.value;
            });
            fVis.addBinding(visibility, 'textField3D').on('change', (ev) => {
                groups.textGroup.visible = ev.value;
            });
            fVis.addBinding(visibility, 'particles').on('change', (ev) => {
                groups.particleGroup.visible = ev.value;
            });
            fVis.addBinding(visibility, 'ribbonTrail').on('change', (ev) => {
                groups.ribbonGroup.visible = ev.value;
            });

            const fStats = pane.addFolder({title: 'Render Stats', expanded: false});
            fStats.addBinding(stats, 'num3DObjects', {readonly: true, format: (v) => `${Math.round(v)}`});
            fStats.addBinding(stats, 'numDrawCalls', {readonly: true, format: (v) => `${Math.round(v)}`});
            fStats.addBinding(stats, 'numTriangles', {readonly: true, format: (v) => `${Math.round(v)}`});
        }
    });
};
