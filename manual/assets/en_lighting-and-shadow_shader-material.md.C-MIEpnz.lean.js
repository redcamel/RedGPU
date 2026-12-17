import{D as a,o as h,c as p,a2 as e,G as i,w as d}from"./chunks/framework.n5RLHRfo.js";const E=JSON.parse(`{"title":"ShaderMaterial","description":"Learn how to write declarative custom WGSL fragment shaders with uniforms and textures using RedGPU's ShaderMaterial.","frontmatter":{"title":"ShaderMaterial","description":"Learn how to write declarative custom WGSL fragment shaders with uniforms and textures using RedGPU's ShaderMaterial.","order":4},"headers":[],"relativePath":"en/lighting-and-shadow/shader-material.md","filePath":"en/lighting-and-shadow/shader-material.md","lastUpdated":1797434379000}`),o={name:"en/lighting-and-shadow/shader-material.md"},m=Object.assign(o,{setup(k){const t=`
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
`;return(c,s)=>{const n=a("MermaidResponsive"),l=a("ClientOnly"),r=a("ExampleFrame");return h(),p("div",null,[s[0]||(s[0]=e("",3)),i(l,null,{default:d(()=>[i(n,{definition:t})]),_:1}),s[1]||(s[1]=e("",5)),i(r,{src:"/RedGPU/examples/3d/material/shaderMaterial/hologram/"}),s[2]||(s[2]=e("",12))])}}});export{E as __pageData,m as default};
