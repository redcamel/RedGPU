---
title: RibbonTrail
order: 3
---

<script setup>
const trailGraph = `
    Target["Target Object (Mesh · Group3D)"] -->|Sample world position each frame| Ring["Ring Buffer (Fixed-size vertex updates)"]
    Ring -->|Camera-facing or fixed-up expansion| Trail["RibbonTrail (Dynamic Ribbon Mesh)"]
    Trail --> Material["material (Texture · UV Scroll · Blend)"]
    Trail --> Color["colorOverLifetime (1D Color LUT)"]

    style Target fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Ring fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Trail fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Material fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Color fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`
</script>

# RibbonTrail

`RibbonTrail` generates a continuous, real-time ribbon mesh along the path of a moving 3D object such as a sword tip,
missile nozzle, or energy orb.

## 1. Architecture and Role

<ClientOnly>
  <MermaidResponsive :definition="trailGraph" />
</ClientOnly>

Each frame, `RibbonTrail` samples the world position of its `target` object into a fixed-size ring buffer and expires
tail points once they exceed `lifetime`.

- **Attach to Scene Root**: Because trail points are recorded in world space, always add the trail directly via
  `scene.addChild(trail)` rather than making it a child of the tracked object.
- **Width Tapering and Emission Control**: Ribbons taper smoothly from `startWidth` to `endWidth`, and you can toggle
  `emitting` on and off to leave trails only during specific swing windows.
- **Texture UV Scrolling**: Combine `trail.material.uvTileX` and `uvScrollSpeed` with seamless streak textures for
  lightning arcs, fire trails, or ink brush strokes.

## 2. Basic Usage

Assign the tracked 3D object to `trail.target` and attach the trail to the `Scene` root.

```javascript
const trail = new RedGPU.Display.RibbonTrail(redGPUContext, 128);
trail.target = swordTipMesh;
trail.lifetime = 0.5;
trail.startWidth = 1.2;
trail.endWidth = 0.0;
trail.minVertexDistance = 0.05;

trail.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(
    redGPUContext,
    'assets/particle/ribbon_lightning.png'
);
trail.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE;
trail.material.uvTileX = 2.0;
trail.material.uvScrollSpeed = 3.0;

trail.colorOverLifetime.setGradient([
    { time: 0.0, color: [1.0, 1.0, 1.0, 1.0] },
    { time: 0.3, color: [0.25, 0.88, 1.0, 0.9] },
    { time: 1.0, color: [0.1, 0.2, 0.8, 0.0] },
]);

// Points are recorded in world space, so add to the Scene root
scene.addChild(trail);
```

### Key Properties

| Property                      | Default       | Description                                                                     |
|:------------------------------|:--------------|:--------------------------------------------------------------------------------|
| **`target`**                  | `null`        | 3D object whose world position is sampled each frame                            |
| **`lifetime`**                | `0.5`         | Duration in seconds before each trail point expires                             |
| **`startWidth` / `endWidth`** | `0.8` / `0.0` | Ribbon width at the head (newest) and tail (oldest)                             |
| **`minVertexDistance`**       | `0.08`        | Minimum travel distance required before appending a new point                   |
| **`emitting`**                | `true`        | When `false`, pauses recording new points while existing tail segments fade out |
| **`useCameraFacing`**         | `true`        | Keeps ribbon faces oriented toward the active camera                            |

<iframe src="/RedGPU/examples/3d/particle/ribbonTrailTexture/"></iframe>

---

## Related Examples

- [RibbonTrail Texture](/RedGPU/examples/3d/particle/ribbonTrailTexture/)
- [RibbonTrail Showcase](/RedGPU/examples/3d/particle/ribbonTrail/)

---

## Next Steps

Now that you have completed the Particle chapter, move on to Extended Objects to learn about glTF model loading,
instanced meshes, sprites, and 3D text.

- **[Extended Objects](../extended-objects/index.md)**
