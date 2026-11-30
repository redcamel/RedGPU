<p align="center">
  <img src="examples/assets/logo/logo-128.png" alt="RedGPU Logo" width="84" />
</p>

<h1 align="center">RedGPU</h1>

<p align="center">
  <strong>TypeScript WebGPU 3D/2D graphics engine</strong><br/>
  Built from the ground up for WebGPU — PBR, glTF 2.0 (23 extensions), Post-Effects, and Physics.
</p>

<p align="center">
  <a href="https://github.com/redcamel/RedGPU/releases/latest">
    <img src="https://img.shields.io/github/v/release/redcamel/RedGPU?style=flat-square&logo=github&label=Release" alt="Latest Release" />
  </a>
  <a href="https://github.com/redcamel/RedGPU/actions/workflows/ci-test.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/redcamel/RedGPU/ci-test.yml?branch=master&style=flat-square&label=CI" alt="CI Status" />
  </a>
  <a href="LICENCE.md">
    <img src="https://img.shields.io/github/license/redcamel/RedGPU?style=flat-square" alt="MIT License" />
  </a>
  <a href="https://github.com/redcamel/RedGPU/stargazers">
    <img src="https://img.shields.io/github/stars/redcamel/RedGPU?style=flat-square" alt="GitHub Stars" />
  </a>
  <a href="https://twitter.com/redcamel15">
    <img src="https://img.shields.io/twitter/follow/redcamel15.svg?style=social" alt="Follow on X" />
  </a>
</p>

<p align="center">
  <a href="https://redcamel.github.io/RedGPU/examples/"><strong>🎮 Live Examples</strong></a> ·
  <a href="https://redcamel.github.io/RedGPU/manual/"><strong>📖 User Manual</strong></a> ·
  <a href="https://redcamel.github.io/RedGPU/manual/en/api/RedGPU-API/namespaces/RedGPU/README.html"><strong>📚 API Reference</strong></a> ·
  <a href="https://github.com/redcamel/RedGPU/releases"><strong>🚀 Releases</strong></a>
</p>

<video controls src="https://github.com/user-attachments/assets/a6c7c451-56a9-402f-9479-23b01be71861" width="100%"></video>

---

## ✨ Key Features

| Category                                | Highlights                                                                                                                                                                                                                                                          |
|:----------------------------------------|:--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Self-Contained ESM & On-Demand WASM** | Ships as a single ES module ready to run directly in the browser without a bundler. Heavy WASM decoders (Draco, Meshopt, KTX2 BasisU) load on demand (`+0 KB` core bundle overhead).                                                                                |
| **glTF 2.0 (23 Extensions)**            | Full PBR extensions + `KHR_draco_mesh_compression`, `KHR`/`EXT_meshopt_compression`, `KHR_texture_basisu`, `KHR_materials_variants`, `KHR_animation_pointer`, `KHR_node_visibility`, `KHR_mesh_quantization`, Zero-Copy GLB parsing, and Zero-GC animation updates. |
| **PBR & Lighting**                      | Metallic-Roughness, Clearcoat, Sheen, Iridescence, Anisotropy, Specular, 2-Pass Transmission & Volume, HDR IBL, Directional / Point / Spot lights, and shadow mapping.                                                                                              |
| **Antialiasing & Post-Effects**         | TAA (with motion vectors & Kawase+Karis transmission downsampling), MSAA, FXAA, Bloom, Auto Exposure, Tone Mapping (Khronos PBR Neutral, ACES Filmic, Linear), SSAO, SSR, DoF, and custom post-effects.                                                             |
| **Unified 3D & 2D Engine**              | Scene graph, GPU Instancing, LOD, Skinning & Morph targets, `TextField2D` / `TextField3D`, Sprites, Particle systems, Atmosphere, Water/Lake, and optional Rapier 3D physics plugin.                                                                                |

---

## 🚀 Quick Start

RedGPU ships as a single ES module that runs directly in any WebGPU-enabled browser — no bundler required.

```html
<canvas id="redgpu-canvas" style="width: 100vw; height: 100vh; display: block;"></canvas>
<script type="module">
    import * as RedGPU from 'https://redcamel.github.io/RedGPU/dist/index.js';

    const canvas = document.getElementById('redgpu-canvas');

    RedGPU.init(canvas, (redGPUContext) => {
        const scene = new RedGPU.Display.Scene();
        const light = new RedGPU.Light.DirectionalLight();
        scene.lightManager.addDirectionalLight(light);

        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 5;

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const mesh = new RedGPU.Display.Mesh(
                redGPUContext,
                new RedGPU.Primitive.Box(redGPUContext),
                new RedGPU.Material.PhongMaterial(redGPUContext, '#4fc3f7')
        );
        scene.addChild(mesh);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
            mesh.rotationX += 0.5;
            mesh.rotationY += 0.8;
        });
    });
</script>
```

### Loading a glTF / GLB Model (`async/await`)

```javascript
const controller = new AbortController();
const loader = await RedGPU.GLTFLoader.loadAsync(redGPUContext, 'model.glb', {
    signal: controller.signal
});

scene.addChild(loader.resultMesh);
```

---

## 🎮 Featured Live Examples

- [**glTF 6-Format Comparison (glTF · GLB · Draco ·
  Meshopt)**](https://redcamel.github.io/RedGPU/examples/gltf/formats/brainStemAllFormats/)
- [**`KHR_materials_variants` Real-Time Material
  Switching**](https://redcamel.github.io/RedGPU/examples/gltf/gltfExtensions/materialsVariants/)
- [**`KHR_animation_pointer` Keyframe Material & UV
  Animation**](https://redcamel.github.io/RedGPU/examples/gltf/gltfExtensions/animationPointer/potOfCoalsAnimationPointer/)
- [**2-Pass Transmission + TAA
  Stabilization**](https://redcamel.github.io/RedGPU/examples/gltf/gltfExtensions/transmission/commercialRefrigerator/)
- [**500× Skinned Characters Performance
  Benchmark**](https://redcamel.github.io/RedGPU/examples/gltf/animation/performance/mediumLoadSkinning/)
- [**Browse All Examples →**](https://redcamel.github.io/RedGPU/examples/)

---

## 🎬 More Showcase Videos

<details>
<summary>Click to expand showcase videos (4)</summary>
<br/>
<video controls src="https://github.com/user-attachments/assets/b077eca0-81e3-47f5-a710-49033f3219b4" width="100%"></video>
<video controls src="https://github.com/user-attachments/assets/e46b2e21-3173-43fb-948f-a68f6fcfb424" width="100%"></video>
<video controls src="https://github.com/user-attachments/assets/3115b699-9b3e-45f2-9e3b-682db04bcc03" width="100%"></video>
<video controls src="https://github.com/user-attachments/assets/2bb100e7-fb48-43c8-8144-963cec280de9" width="100%"></video>
</details>

---

## 🌐 Browser Support

RedGPU targets browsers with native [WebGPU](https://www.w3.org/TR/webgpu/) support:

- **Chrome / Edge** (Desktop & Android)
- **Safari** (macOS / iOS with WebGPU enabled)
- **Firefox** (Nightly / WebGPU enabled)

---

## 🛠️ Development

```bash
npm install
npm run typecheck   # TypeScript static type check
npm run test:unit   # Vitest unit tests
npm run build       # Rollup production bundle (core + Rapier plugin)
npm run test:e2e    # Playwright Chromium WebGPU E2E tests
```

---

## 📄 License

RedGPU is released under the [MIT License](LICENCE.md).
