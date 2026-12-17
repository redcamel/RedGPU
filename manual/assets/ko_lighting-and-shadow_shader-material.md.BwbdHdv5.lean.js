import{D as a,o as p,c as r,a2 as i,G as e,w as d}from"./chunks/framework.n5RLHRfo.js";const g=JSON.parse('{"title":"ShaderMaterial","description":"RedGPU의 ShaderMaterial로 커스텀 WGSL 프래그먼트 셰이더, 유니폼, 텍스처 바인딩을 선언적으로 구성하는 방법을 안내합니다.","frontmatter":{"title":"ShaderMaterial","description":"RedGPU의 ShaderMaterial로 커스텀 WGSL 프래그먼트 셰이더, 유니폼, 텍스처 바인딩을 선언적으로 구성하는 방법을 안내합니다.","order":4},"headers":[],"relativePath":"ko/lighting-and-shadow/shader-material.md","filePath":"ko/lighting-and-shadow/shader-material.md","lastUpdated":1797434379000}'),k={name:"ko/lighting-and-shadow/shader-material.md"},m=Object.assign(k,{setup(o){const t=`
    Options["ShaderMaterial 옵션"] --> Uniforms["uniforms (스칼라 · 벡터 · Color)"]
    Options --> Textures["textures (텍스처 + 자동 Sampler)"]
    Options --> Body["fragmentBody (WGSL 본문)"]
    Uniforms --> Material["ShaderMaterial"]
    Textures --> Material
    Body --> Material
    Material -->|엔진 파이프라인 자동 상속| Pipeline["스키닝 · 인스턴싱 · TAA · 피킹 지원"]

    style Options fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Uniforms fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Textures fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Body fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Material fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Pipeline fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`;return(c,s)=>{const n=a("MermaidResponsive"),l=a("ClientOnly"),h=a("ExampleFrame");return p(),r("div",null,[s[0]||(s[0]=i("",3)),e(l,null,{default:d(()=>[e(n,{definition:t})]),_:1}),s[1]||(s[1]=i("",5)),e(h,{src:"/RedGPU/examples/3d/material/shaderMaterial/hologram/"}),s[2]||(s[2]=i("",12))])}}});export{g as __pageData,m as default};
