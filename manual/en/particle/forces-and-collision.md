---
title: Forces & Collision
order: 2
---

<script setup>
const forcesGraph = `
    Sim["GPU Compute Simulation Step"] --> Gravity["Basic Physics (gravity · drag)"]
    Sim --> Curl["3D Curl Noise (Fluid Turbulence)"]
    Sim --> Wind["WindManager Integration (Scene Wind)"]
    Gravity --> Collision["Plane Collision (Bounce · Friction · Life Loss)"]
    Curl --> Collision
    Wind --> Collision

    style Sim fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Gravity fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Curl fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Wind fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Collision fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`
</script>

# Forces & Collision

Combine the `forces` and `collision` modules to build swirling smoke, wind-blown embers, and bouncing sparks that react
to the environment.

## 1. Architecture and Role

<ClientOnly>
  <MermaidResponsive :definition="forcesGraph" />
</ClientOnly>

Both external force fields and plane collisions run in parallel inside the GPU Compute Shader, keeping CPU overhead
minimal even at tens of thousands of particles.

- **3D Curl Noise**: Generates divergence-free turbulence so particles flow in smooth, organic eddies instead of
  clumping together.
- **Global Wind Integration**: Reads direction, speed, and strength directly from `scene.windManager` so particles match
  foliage and water motion.
- **Floor Plane Collision**: Reflects particles hitting `planeY` with configurable bounce, horizontal friction, and
  lifetime loss.

## 2. Configuring Forces and Collisions

```javascript
// 1. Enable the scene-wide wind field
scene.windManager.enabled = true;
scene.windManager.directionAngle = 25;
scene.windManager.strength = 5.0;

// 2. Configure 3D Curl Noise and wind response
emitter.forces.curlNoiseStrength = 2.4;
emitter.forces.curlNoiseFrequency = 0.3;
emitter.forces.curlNoiseScrollSpeed = 0.5;
emitter.forces.useWind = true;
emitter.forces.windMultiplier = 1.5;

// 3. Enable floor plane collision
emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
emitter.collision.planeY = 0.05;
emitter.collision.bounce = 0.6;
emitter.collision.friction = 0.2;
emitter.collision.lifeLoss = 0.12;
```

| Module          | Properties                       | Description                                                                  |
|:----------------|:---------------------------------|:-----------------------------------------------------------------------------|
| **`forces`**    | `curlNoiseStrength`              | Turbulence acceleration strength (`0` disables Curl Noise)                   |
| **`forces`**    | `curlNoiseFrequency`             | Spatial frequency of turbulence eddies                                       |
| **`forces`**    | `useWind`, `windMultiplier`      | Toggles `scene.windManager` integration and response multiplier              |
| **`collision`** | `mode`, `planeY`                 | Collision mode (`NONE` / `PLANE`) and floor Y height                         |
| **`collision`** | `bounce`, `friction`, `lifeLoss` | Restitution, horizontal damping, and lifetime loss ratio on impact (`0 ~ 1`) |

<iframe src="/RedGPU/examples/3d/particle/forcesAndCollision/"></iframe>

## 3. High-Volume Performance Tips

All `ParticleEmitter` instances on the same GPU device share a single Compute Pipeline, allowing smooth simulation of
50,000 to 200,000 particles or multiple simultaneous emitters.

- **Size `maxParticles` appropriately**: Match `maxParticles` closely to the peak active count
  (`emission.rate × maxLifetime`) to avoid unnecessary vertex shader work.
- **Disable unused Curl Noise**: When `curlNoiseStrength` is `0`, the shader skips 3D noise evaluation completely,
  saving GPU compute cycles for simple ballistic effects.

<iframe src="/RedGPU/examples/3d/particle/performance/"></iframe>

---

## Related Examples

- [Forces & Collision](/RedGPU/examples/3d/particle/forcesAndCollision/)
- [Performance Benchmark](/RedGPU/examples/3d/particle/performance/)

---

## Next Steps

With point-based particles covered, move on to `RibbonTrail` to generate continuous ribbon meshes along moving object
paths.

- **[RibbonTrail](./ribbon-trail.md)**
