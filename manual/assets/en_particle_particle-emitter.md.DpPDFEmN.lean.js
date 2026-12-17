import{D as i,o as p,c as r,a2 as a,G as e,w as k}from"./chunks/framework.n5RLHRfo.js";const g=JSON.parse('{"title":"ParticleEmitter","description":"ParticleEmitter simulates and renders thousands of particles in parallel on the GPU for effects such as fire, smoke, rain, and sparks. Because it extend...","frontmatter":{"title":"ParticleEmitter","order":1},"headers":[],"relativePath":"en/particle/particle-emitter.md","filePath":"en/particle/particle-emitter.md","lastUpdated":1797434379000}'),d={name:"en/particle/particle-emitter.md"},y=Object.assign(d,{setup(o){const t=`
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
`;return(E,s)=>{const n=i("MermaidResponsive"),l=i("ClientOnly"),h=i("ExampleFrame");return p(),r("div",null,[s[0]||(s[0]=a("",3)),e(l,null,{default:k(()=>[e(n,{definition:t})]),_:1}),s[1]||(s[1]=a("",5)),e(h,{src:"/RedGPU/examples/3d/particle/basic/"}),s[2]||(s[2]=a("",16))])}}});export{g as __pageData,y as default};
