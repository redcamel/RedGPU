import{_ as d}from"./chunks/landscape.BIYGyu45.js";import{D as a,o,c as i,a2 as t,G as s,w as c}from"./chunks/framework.n5RLHRfo.js";const P=JSON.parse('{"title":"Landscape & Ecosystem","description":"RedGPU에서 타일 스트리밍 하이트맵 지형, 멀티레이어 PBR 스플랫, GPU 절차적 잔디 및 원거리 수목 LOD 임포스터로 대규모 오픈월드를 구축하는 방법을 안내합니다.","frontmatter":{"title":"Landscape & Ecosystem","description":"RedGPU에서 타일 스트리밍 하이트맵 지형, 멀티레이어 PBR 스플랫, GPU 절차적 잔디 및 원거리 수목 LOD 임포스터로 대규모 오픈월드를 구축하는 방법을 안내합니다.","order":12},"headers":[],"relativePath":"ko/landscape/index.md","filePath":"ko/landscape/index.md","lastUpdated":1796019894000}'),p={name:"ko/landscape/index.md"},G=Object.assign(p,{setup(m){const r=`
    graph TD
        Scene["RedGPU.Display.Scene"] -->|scene.landscape| Landscape["Landscape"]
        Landscape --> Terrain["1. Terrain (Global Heightmap & LOD)"]
        Landscape --> Material["2. Multi-Layer Splatting (LandscapeMaterial)"]
        Landscape --> Streaming["3. Tile Streaming (On-Demand Tiles)"]
        Landscape --> Grass["4. Procedural Grass (GrassManager)"]
        Landscape --> Foliage["5. Foliage & Impostors (FoliageManager)"]

        style Scene fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
        style Landscape fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
        style Terrain fill:#f4f4f5,stroke:#d4d4d8,color:#3f3f46,stroke-width:1px
        style Material fill:#f4f4f5,stroke:#d4d4d8,color:#3f3f46,stroke-width:1px
        style Streaming fill:#f4f4f5,stroke:#d4d4d8,color:#3f3f46,stroke-width:1px
        style Grass fill:#f4f4f5,stroke:#d4d4d8,color:#3f3f46,stroke-width:1px
        style Foliage fill:#f4f4f5,stroke:#d4d4d8,color:#3f3f46,stroke-width:1px
`;return(g,e)=>{const l=a("MermaidResponsive"),n=a("ClientOnly");return o(),i("div",null,[e[0]||(e[0]=t("",4)),s(n,null,{default:c(()=>[s(l,{definition:r})]),_:1}),e[1]||(e[1]=t("",8))])}}});export{P as __pageData,G as default};
