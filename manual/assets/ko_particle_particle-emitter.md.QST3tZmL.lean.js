import{D as i,o as p,c as k,a2 as a,G as e,w as r}from"./chunks/framework.n5RLHRfo.js";const g=JSON.parse('{"title":"ParticleEmitter","description":"ParticleEmitter 는 불꽃, 연기, 비, 마법 효과처럼 수많은 입자가 동시에 움직이는 연출을 GPU에서 병렬 계산해 그리는 객체입니다. Mesh 를 상속하므로 일반 3D 오브젝트와 똑같이 Scene 이나 다른 Group3D 의 자식으로 바로 추가해 사용할 수 있...","frontmatter":{"title":"ParticleEmitter","order":1},"headers":[],"relativePath":"ko/particle/particle-emitter.md","filePath":"ko/particle/particle-emitter.md","lastUpdated":1797434379000}'),E={name:"ko/particle/particle-emitter.md"},y=Object.assign(E,{setup(d){const t=`
    Scene["Scene"] -->|scene.addChild| Emitter["ParticleEmitter (GPU Compute 시뮬레이션)"]
    Emitter --> Emission["emission (방출 속도·버스트)"]
    Emitter --> Shape["shape (8종 방출 형상)"]
    Emitter --> Color["colorOverLifetime (1D 색상 LUT)"]
    Emitter --> Flipbook["flipbook (스프라이트 시트)"]
    Emitter --> Forces["forces / collision (외력·충돌)"]

    style Scene fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Emitter fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Emission fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Shape fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Color fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Flipbook fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Forces fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`;return(o,s)=>{const n=i("MermaidResponsive"),l=i("ClientOnly"),h=i("ExampleFrame");return p(),k("div",null,[s[0]||(s[0]=a("",3)),e(l,null,{default:r(()=>[e(n,{definition:t})]),_:1}),s[1]||(s[1]=a("",5)),e(h,{src:"/RedGPU/examples/3d/particle/basic/"}),s[2]||(s[2]=a("",16))])}}});export{g as __pageData,y as default};
