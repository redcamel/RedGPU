import{D as i,o as r,c as k,a2 as a,G as t,w as p}from"./chunks/framework.n5RLHRfo.js";const c=JSON.parse('{"title":"RibbonTrail","description":"RibbonTrail 은 검 끝, 미사일 노즐, 에너지 구체처럼 빠르게 움직이는 3D 오브젝트의 이동 경로를 따라 연속된 리본 메쉬를 실시간으로 그리는 객체입니다.","frontmatter":{"title":"RibbonTrail","order":3},"headers":[],"relativePath":"ko/particle/ribbon-trail.md","filePath":"ko/particle/ribbon-trail.md","lastUpdated":1797434379000}'),d={name:"ko/particle/ribbon-trail.md"},y=Object.assign(d,{setup(o){const e=`
    Target["추적 대상 (Mesh · Group3D)"] -->|매 프레임 월드 좌표 샘플링| Ring["링 버퍼 (고정 크기 정점 갱신)"]
    Ring -->|카메라 지향 또는 고정 Up 확장| Trail["RibbonTrail (동적 리본 메쉬)"]
    Trail --> Material["material (텍스처 · UV 스크롤 · 블렌드)"]
    Trail --> Color["colorOverLifetime (1D 색상 LUT)"]

    style Target fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Ring fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Trail fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Material fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Color fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`;return(E,s)=>{const l=i("MermaidResponsive"),n=i("ClientOnly"),h=i("ExampleFrame");return r(),k("div",null,[s[0]||(s[0]=a("",3)),t(n,null,{default:p(()=>[t(l,{definition:e})]),_:1}),s[1]||(s[1]=a("",7)),t(h,{src:"/RedGPU/examples/3d/particle/ribbonTrailTexture/"}),s[2]||(s[2]=a("",7))])}}});export{c as __pageData,y as default};
