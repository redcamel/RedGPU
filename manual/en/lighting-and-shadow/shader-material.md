---
title: ShaderMaterial
description: Learn how to write declarative custom WGSL fragment shaders with uniforms and textures using RedGPU's ShaderMaterial.
order: 4
---

<script setup>
const shaderGraph = `
    Options["ShaderMaterial Options"] --> Uniforms["uniforms (Scalar · Vector · Color)"]
    Options --> Textures["textures (Texture + Auto Sampler)"]
    Options --> Body["fragmentBody (WGSL Body)"]
    Uniforms --> Material["ShaderMaterial"]
    Textures --> Material
    Body --> Material
    Material -->|Inherits engine pipelines| Pipeline["Skinning · Instancing · TAA · Picking"]

    style Options fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Uniforms fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Textures fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Body fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Material fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Pipeline fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`
</script>

# ShaderMaterial

Use `ShaderMaterial` when you need stylized or custom effects beyond built-in materials (`PhongMaterial`,
`PBRMaterial`), such as toon shading, holograms, dissolve transitions, or screen-space reflections.

## 1. Architecture and Role

<ClientOnly>
  <MermaidResponsive :definition="shaderGraph" />
</ClientOnly>

Writing a raw WebGPU shader from scratch requires manual bind group layouts, 16-byte uniform padding, vertex pipelines,
and picking passes. `ShaderMaterial` handles all of that boilerplate automatically.

- **Declarative Uniforms and Textures**: Pass plain `uniforms` and `textures` maps, and RedGPU generates the WGSL
  `Uniforms` struct, `@binding` slots, and paired `<name>Sampler` bindings automatically.
- **Fragment-Focused Authoring**: Write only the `fragmentBody` returning a `vec4<f32>` color instead of managing full
  shader headers.
- **Automatic Pipeline Inheritance**: Skinning, instancing, TAA motion vectors, and GPU mouse picking work out of the
  box.
- **Per-Frame Uniform Updates**: Call `setUniform()` each frame to update GPU uniform memory without per-frame
  allocations.

## 2. Basic Usage

Declare custom parameters in `uniforms` and compute the output RGBA color inside `fragmentBody` using `uniforms.<name>`,
`inputData` (`vertexPosition`, `vertexNormal`, `uv`, `position`), and `systemUniforms`.

```javascript
const baseColor = new RedGPU.Color.ColorRGBA(56, 189, 248, 1);

const material = new RedGPU.Material.ShaderMaterial(redGPUContext, {
    uniforms: {
        uTime: 0.0,
        uBaseColor: baseColor,
        uRimPower: 3.0,
    },
    fragmentBody: `
        let N = normalize(inputData.vertexNormal);
        let V = normalize(systemUniforms.camera.cameraPosition - inputData.vertexPosition);
        let rim = pow(1.0 - max(dot(N, V), 0.0), uniforms.uRimPower);
        let scan = sin(inputData.vertexPosition.y * 18.0 - uniforms.uTime * 6.0) * 0.5 + 0.5;
        let color = uniforms.uBaseColor.rgb * (0.4 + rim * 1.2) * (0.7 + scan * 0.3);
        return vec4<f32>(color, clamp(0.25 + rim * 0.75, 0.0, 1.0));
    `,
});
material.transparent = true;

const mesh = new RedGPU.Display.Mesh(
    redGPUContext,
    new RedGPU.Primitive.TorusKnot(redGPUContext),
    material
);
scene.addChild(mesh);

// Update uniforms each frame in the render loop
renderer.start(redGPUContext, (time) => {
    material.setUniform('uTime', time * 0.001);
});
```

<iframe src="/RedGPU/examples/3d/material/shaderMaterial/hologram/"></iframe>

## 3. Binding Custom Textures

Any texture class (`BitmapTexture`, `SimplexTexture`, `DataTexture`, `CanvasTexture`, `VideoTexture`,
`RenderTargetTexture`) can be passed directly in `textures`. Binding a texture as `uNoise` automatically exposes both
`uNoise` and `uNoiseSampler` inside WGSL.

```javascript
const noiseTexture = new RedGPU.Resource.SimplexTexture(redGPUContext);

const dissolveMaterial = new RedGPU.Material.ShaderMaterial(redGPUContext, {
    uniforms: {
        uThreshold: 0.45,
        uEdgeColor: [1.0, 0.45, 0.1, 1.0],
    },
    textures: {
        uNoise: noiseTexture,
    },
    fragmentBody: `
        let n = textureSample(uNoise, uNoiseSampler, inputData.uv).r;
        if (n < uniforms.uThreshold) {
            discard;
        }
        let edge = smoothstep(uniforms.uThreshold + 0.08, uniforms.uThreshold, n);
        let color = mix(vec3<f32>(0.25, 0.55, 0.9), uniforms.uEdgeColor.rgb * 2.0, edge);
        return vec4<f32>(color, 1.0);
    `,
});
```

### Built-in Fragment Inputs

| Identifier                                 | Description                                                        |
|:-------------------------------------------|:-------------------------------------------------------------------|
| **`inputData.vertexPosition`**             | World-space 3D position of the fragment (`vec3<f32>`)              |
| **`inputData.vertexNormal`**               | Interpolated world-space normal vector (`vec3<f32>`)               |
| **`inputData.uv`**                         | Mesh texture UV coordinates (`vec2<f32>`)                          |
| **`inputData.position`**                   | Screen-space pixel coordinates (`@builtin(position)`, `vec4<f32>`) |
| **`systemUniforms.camera.cameraPosition`** | Active camera world position (`vec3<f32>`)                         |
| **`systemUniforms.resolution`**            | Active viewport width and height (`vec2<f32>`)                     |

---

## Related Examples

- [Toon Shading](/RedGPU/examples/3d/material/shaderMaterial/toonShading/)
- [Hologram](/RedGPU/examples/3d/material/shaderMaterial/hologram/)
- [Dissolve](/RedGPU/examples/3d/material/shaderMaterial/dissolve/)

---

## Next Steps

Now that you can build custom shader materials, continue to the Shadow System to learn how to cast and configure
real-time shadows.

- **[Shadow](./shadow.md)**
