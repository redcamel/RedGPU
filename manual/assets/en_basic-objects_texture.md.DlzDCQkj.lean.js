import{D as t,o as k,c as o,k as a,a as s,G as i,w as n,a2 as r}from"./chunks/framework.n5RLHRfo.js";const y=JSON.parse(`{"title":"Texture","description":"By applying real photos or illustrations to an object's surface instead of simple colors, you can create much more realistic 3D objects. In RedGPU, imag...","frontmatter":{"title":"Texture","order":3},"headers":[],"relativePath":"en/basic-objects/texture.md","filePath":"en/basic-objects/texture.md","lastUpdated":1797434625000}`),c={name:"en/basic-objects/texture.md"},u=Object.assign(c,{setup(g){const p=`
    Img["Image URL/File"] -->|Load| Texture["BitmapTexture (Resource)"]
    Texture -->|Reference| Material["BitmapMaterial (Material)"]
    Material -->|Apply| Mesh["Mesh (Display Object)"]

    %% Grayscale styles applied
    style Img fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Texture fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Material fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Mesh fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
`;return(m,e)=>{const h=t("MermaidResponsive"),l=t("ClientOnly"),d=t("CodePen");return k(),o("div",null,[e[1]||(e[1]=a("h1",{id:"texture",tabindex:"-1"},[s("Texture "),a("a",{class:"header-anchor",href:"#texture","aria-label":'Permalink to "Texture"'},"​")],-1)),e[2]||(e[2]=a("p",null,[s("By applying real photos or illustrations to an object's surface instead of simple colors, you can create much more realistic 3D objects. In RedGPU, image files are loaded as "),a("strong",null,"BitmapTexture"),s(" and applied to objects using "),a("strong",null,"BitmapMaterial"),s(".")],-1)),i(l,null,{default:n(()=>[i(h,{definition:p})]),_:1}),e[3]||(e[3]=r("",11)),i(l,null,{default:n(()=>[i(d,{title:"RedGPU Basics - Texture",slugHash:"mesh-texture"},{default:n(()=>[...e[0]||(e[0]=[a("pre",{"data-lang":"html"},`<canvas id="redgpu-canvas"></canvas>
`,-1),a("pre",{"data-lang":"css"},`body { margin: 0; overflow: hidden; background: #000; }
canvas { display: block; width: 100vw; height: 100vh; }
`,-1),a("pre",{"data-lang":"js"},[s(`import * as RedGPU from "https://redcamel.github.io/RedGPU/dist/index.js";
`),a("p",null,'const canvas = document.getElementById("redgpu-canvas");'),s(`
`),a("p",null,`RedGPU.init(canvas, (redGPUContext) => {
const scene = new RedGPU.Display.Scene();`),s(`
`),a("pre",null,[a("code",null,`const texture = new RedGPU.Resource.BitmapTexture(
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
`)]),s(`
`),a("p",null,"});"),s(`
`)],-1)])]),_:1})]),_:1}),e[4]||(e[4]=r("",9))])}}});export{y as __pageData,u as default};
