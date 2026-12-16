---
title: Texture
order: 3
---

<script setup>
const textureGraph = `
    Img["Image URL/File"] -->|Load| Texture["BitmapTexture (Resource)"]
    Texture -->|Reference| Material["BitmapMaterial (Material)"]
    Material -->|Apply| Mesh["Mesh (Display Object)"]

    %% Grayscale styles applied
    style Img fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Texture fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Material fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Mesh fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
`
</script>

# Texture

By applying real photos or illustrations to an object's surface instead of simple colors, you can create much more
realistic 3D objects. In RedGPU, image files are loaded as **BitmapTexture** and applied to objects using
**BitmapMaterial**.

<ClientOnly>
  <MermaidResponsive :definition="textureGraph" />
</ClientOnly>

## 1. Loading Images: BitmapTexture

To use an image in a 3D engine, you must first convert it into a texture object. Using
`BitmapTexture`, you can create texture data from an image path on the web.

```javascript
// Create texture data by specifying the image path
const texture = new RedGPU.Resource.BitmapTexture(
    redGPUContext,
    'https://redcamel.github.io/RedGPU/examples/assets/UV_Grid_Sm.jpg'
);
```

> [!TIP]
> `BitmapTexture` loads images asynchronously and automatically displays the texture on the screen as soon as loading
completes, without requiring separate loading-check logic.

## 2. Applying to Material: BitmapMaterial

The loaded texture is used as the mesh's appearance through `BitmapMaterial`. You can specify it directly in the
constructor or assign it to the `diffuseTexture` property.

```javascript
// 1. Create a material using the texture
const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);

// 2. Create a mesh and apply the material
const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
```

## 3. Practice: Creating a Textured Box

Let's load a real image and apply it to a rotating box.

```javascript
import * as RedGPU from "https://redcamel.github.io/RedGPU/dist/index.js";

const canvas = document.getElementById('redgpu-canvas');

RedGPU.init(canvas, (redGPUContext) => {
    const scene = new RedGPU.Display.Scene();
    
    // 1. Create a texture
    const texture = new RedGPU.Resource.BitmapTexture(
        redGPUContext,
        'https://redcamel.github.io/RedGPU/examples/assets/UV_Grid_Sm.jpg'
    );

    // 2. Create a Bitmap Material and link the texture
    const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);

    // 3. Create a Mesh (Box)
    const box = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext),
        material
    );
    scene.addChild(box);

    const controller = new RedGPU.Camera.OrbitController(redGPUContext);
    const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
    redGPUContext.addView(view);

    const renderer = new RedGPU.Renderer();
    renderer.start(redGPUContext, () => {
        box.rotationX += 1;
        box.rotationY += 1;
    });
});
```

### Live Demo

<ClientOnly>
<CodePen title="RedGPU Basics - Texture" slugHash="mesh-texture">
<pre data-lang="html">
&lt;canvas id="redgpu-canvas"&gt;&lt;/canvas&gt;
</pre>
<pre data-lang="css">
body { margin: 0; overflow: hidden; background: #000; }
canvas { display: block; width: 100vw; height: 100vh; }
</pre>
<pre data-lang="js">
import * as RedGPU from "https://redcamel.github.io/RedGPU/dist/index.js";

const canvas = document.getElementById("redgpu-canvas");

RedGPU.init(canvas, (redGPUContext) => {
    const scene = new RedGPU.Display.Scene();
    
    const texture = new RedGPU.Resource.BitmapTexture(
        redGPUContext,
        'https://redcamel.github.io/RedGPU/examples/assets/UV_Grid_Sm.jpg'
    );

    const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);

    const mesh = new RedGPU.Display.Mesh(
        redGPUContext, 
        new RedGPU.Primitive.TorusKnot(redGPUContext), 
        material
    );
    scene.addChild(mesh);

    const controller = new RedGPU.Camera.OrbitController(redGPUContext);
    const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
    redGPUContext.addView(view);

    const renderer = new RedGPU.Renderer();
    renderer.start(redGPUContext, () => {
        mesh.rotationX += 1;
        mesh.rotationY += 1;
    });
});
</pre>
</CodePen>
</ClientOnly>

## 4. Dynamic and Offscreen Textures

Beyond static image files, RedGPU provides dedicated texture classes that can be bound directly to `BitmapMaterial`,
`PBRMaterial`, and `ShaderMaterial`:

| Class                     | Primary Use Case                                                           | Update Mechanism                                   |
|:--------------------------|:---------------------------------------------------------------------------|:---------------------------------------------------|
| **`DataTexture`**         | Numeric `Uint8Array` / `Float32Array` heatmaps and partial patch uploads   | `updateData(data, x, y, w, h)`                     |
| **`CanvasTexture`**       | Real-time 2D `HTMLCanvasElement` / `OffscreenCanvas` graphics              | `update()`                                         |
| **`VideoTexture`**        | Live `<video>`, video URLs, and `MediaStream` playback                     | Automatic (`autoUpdate: true`)                     |
| **`RenderTargetTexture`** | Offscreen `View3D` / `View2D` rendering (minimap, CCTV, planar reflection) | `view.renderTarget` or `renderer.renderToTarget()` |

## Related Examples

- [BitmapMaterial Basic](/RedGPU/examples/3d/material/bitmapMaterial/)
- [BitmapTexture Sampler Combination](/RedGPU/examples/3d/texture/bitmapTextureSampler/)
- [Texture Sampler Combination](/RedGPU/examples/3d/texture/samplerCombination/)
- [Material Opacity](/RedGPU/examples/3d/material/opacity/)
- [DataTexture Basic](/RedGPU/examples/3d/texture/dataTexture/basic/)
- [CanvasTexture Basic](/RedGPU/examples/3d/texture/canvasTexture/basic/)
- [VideoTexture Playback](/RedGPU/examples/3d/texture/videoTexture/)
- [RenderTargetTexture Minimap](/RedGPU/examples/3d/renderTarget/minimap/)

---

## Next Steps

Learn how to add depth to space by adding light and shadows, moving beyond simple images.

- **[Lighting and Shadow](../lighting-and-shadow/index.md)**
