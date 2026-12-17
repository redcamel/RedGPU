---
title: ParticleEmitter
order: 1
---

<script setup>
const emitterGraph = `
    Scene["Scene"] -->|scene.addChild| Emitter["ParticleEmitter (GPU Compute Simulation)"]
    Emitter --> Emission["emission (Rate · Burst)"]
    Emitter --> Shape["shape (8 Built-in Shapes)"]
    Emitter --> Color["colorOverLifetime (1D Color LUT)"]
    Emitter --> Flipbook["flipbook (Sprite Sheet)"]
    Emitter --> Forces["forces / collision (Forces · Collision)"]

    style Scene fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Emitter fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Emission fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Shape fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Color fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Flipbook fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Forces fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`
</script>

# ParticleEmitter

`ParticleEmitter` simulates and renders thousands of particles in parallel on the GPU for effects such as fire, smoke,
rain, and sparks. Because it extends `Mesh`, you can attach it directly to a `Scene` or any `Group3D` just like a
standard 3D object.

## 1. Architecture and Role

<ClientOnly>
  <MermaidResponsive :definition="emitterGraph" />
</ClientOnly>

Rather than updating particle positions on the CPU each frame, `ParticleEmitter` computes position, velocity, and
lifetime directly inside a WebGPU Compute Shader.

- **Modular Control**: Emission (`emission`), emitter volume (`shape`), color gradients (`colorOverLifetime`), sprite
  sheets (`flipbook`), external forces (`forces`), and collisions (`collision`) are exposed as automatically created
  sub-modules.
- **3 Render Modes**: Supports camera-facing `BILLBOARD`, velocity-aligned `STRETCHED_BILLBOARD`, and instanced 3D
  `MESH` particles.
- **Simulation Space**: Set `simulationSpace` to `WORLD` so particles trail behind a moving emitter, or `LOCAL` so the
  entire cloud moves rigidly with the emitter.
- **Soft Depth Fading**: Setting `softParticleDistance` smoothly fades particle edges where smoke or fog intersects
  floors and walls.

## 2. Basic Usage

Create a `ParticleEmitter`, configure its emission rate and texture, and add it to the `Scene`.

```javascript
const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {
    maxParticles: 5000,
    simulationSpace: RedGPU.Display.PARTICLE_SIMULATION_SPACE.WORLD,
});

emitter.emission.rate = 300;
emitter.lifetimeRange = [1.5, 3.0];
emitter.speedRange = [2.0, 5.0];
emitter.startSizeRange = [0.2, 0.4];
emitter.endSizeRange = [0.02, 0.08];
emitter.gravity = [0, -9.8, 0];
emitter.drag = 0.5;

emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(
    redGPUContext,
    'assets/particle/soft_glow.png'
);

scene.addChild(emitter);

// Trigger an instant burst for explosions or impacts
emitter.burst(500);
```

<iframe src="/RedGPU/examples/3d/particle/basic/"></iframe>

## 3. Emitter Shapes and Render Modes

### Emitter Shapes

Choose from 8 built-in spawn volumes via `emitter.shape.type`: `POINT`, `BOX`, `SPHERE`, `HEMISPHERE`, `CONE`, `CIRCLE`,
`CYLINDER`, and `MESH`. In `MESH` mode, particles spawn uniformly across the surface area of the geometry passed to
`setSourceGeometry()`.

```javascript
emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
emitter.shape.radius = 0.5;
emitter.shape.angle = 30;

// Emit across the surface of a 3D mesh
// emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.MESH;
// emitter.shape.setSourceGeometry(new RedGPU.Primitive.Torus(redGPUContext, 3, 0.8));
```

### Render Modes

```javascript
// Velocity-stretched sparks or rain streaks
emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;
emitter.stretchLengthScale = 0.6;
emitter.stretchSpeedScale = 0.3;

// 3D mesh particles such as debris or snow
// emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.MESH;
// emitter.geometry = new RedGPU.Primitive.Box(redGPUContext);
```

## 4. Color LUT, Blend Modes, Flipbook, and Soft Particles

- **Color Over Lifetime**: Pass normalized lifetime (`0.0 ~ 1.0`) RGBA stops to `colorOverLifetime.setGradient()` to
  generate a 1D color **LUT**(Lookup Table).
- **Blend Modes**: Switch `emitter.material.blendMode` between `ADDITIVE` (fire and glow), `PREMULTIPLIED`
  (fire-to-smoke transitions), and `ALPHA` (opaque smoke and dust).
- **Flipbook Animation**: Configure grid dimensions and adjacent-frame blending with `emitter.flipbook.set(4, 4, true)`
  for explosion or lightning sheets.
- **Soft Particles**: Set a positive `emitter.softParticleDistance` to smoothly fade particles against scene depth
  geometry.

```javascript
emitter.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE;

emitter.colorOverLifetime.setGradient([
    { time: 0.0, color: [1.0, 0.98, 0.85, 1.0] },
    { time: 0.35, color: [1.0, 0.55, 0.12, 0.85] },
    { time: 1.0, color: [0.3, 0.05, 0.02, 0.0] },
]);

// 4x4 sprite sheet with 2-frame blending
emitter.flipbook.set(4, 4, true);

// Smooth depth fade distance against solid geometry
emitter.softParticleDistance = 1.5;
```

---

## Related Examples

- [Particle Basic](/RedGPU/examples/3d/particle/basic/)
- [Emitter Shapes](/RedGPU/examples/3d/particle/shape/)
- [Stretched Billboard](/RedGPU/examples/3d/particle/stretchedBillboard/)
- [Material & Color LUT](/RedGPU/examples/3d/particle/particleMaterial/)
- [Flipbook Animation](/RedGPU/examples/3d/particle/flipbook/)
- [Soft Particle](/RedGPU/examples/3d/particle/softParticle/)

---

## Next Steps

Now that you know how to configure `ParticleEmitter` appearance and emission, explore 3D Curl Noise turbulence, wind
integration, and floor collisions.

- **[Forces & Collision](./forces-and-collision.md)**
