import{D as a,o as r,c as d,a2 as t,G as s,w as o}from"./chunks/framework.n5RLHRfo.js";const m=JSON.parse('{"title":"WindManager","description":"WindManager is a global environment manager that controls wind direction, speed, and strength across the entire scene. It is automatically created with...","frontmatter":{"title":"WindManager","order":4},"headers":[],"relativePath":"en/environment/wind.md","filePath":"en/environment/wind.md","lastUpdated":1797434625000}'),c={name:"en/environment/wind.md"},k=Object.assign(c,{setup(p){const n=`
    Scene["Scene"] -->|scene.windManager| Wind["WindManager (Global Wind Control)"]
    Wind -->|Direction, Speed & Strength| Foliage["FoliageManager (Trees & Foliage)"]
    Wind -->|Direction, Speed & Strength| Grass["GrassManager (Procedural Grass)"]
    Wind -->|Direction, Speed & Strength| Lake["Lake (Water Surface)"]
    Wind -->|Direction, Speed & Strength| Particle["ParticleEmitter (GPU Particles)"]

    %% Grayscale styles applied
    style Scene fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Wind fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Foliage fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Grass fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Lake fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Particle fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`;return(h,e)=>{const i=a("MermaidResponsive"),l=a("ClientOnly");return r(),d("div",null,[e[0]||(e[0]=t("",2)),s(l,null,{default:o(()=>[s(i,{definition:n})]),_:1}),e[1]||(e[1]=t("",14))])}}});export{m as __pageData,k as default};
