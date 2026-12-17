import{D as t,o as h,c as p,k as i,a as e,G as a,w as k,a2 as l}from"./chunks/framework.n5RLHRfo.js";const f=JSON.parse('{"title":"Forces & Collision","description":"단순한 포물선 낙하를 넘어 자연스러운 연기 흐름, 바람에 흩날리는 불티, 바닥에 부딪혀 튀어 오르는 스파크를 구현하려면 forces 와 collision 모듈을 함께 사용합니다.","frontmatter":{"title":"Forces & Collision","order":2},"headers":[],"relativePath":"ko/particle/forces-and-collision.md","filePath":"ko/particle/forces-and-collision.md","lastUpdated":1797434379000}'),c={name:"ko/particle/forces-and-collision.md"},m=Object.assign(c,{setup(E){const r=`
    Sim["GPU Compute 시뮬레이션 단계"] --> Gravity["기본 물리 (gravity · drag)"]
    Sim --> Curl["3D Curl Noise (유체 소용돌이)"]
    Sim --> Wind["WindManager 연동 (씬 전역 바람장)"]
    Gravity --> Collision["Plane 충돌 판정 (반발·마찰·수명 감쇠)"]
    Curl --> Collision
    Wind --> Collision

    style Sim fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Gravity fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Curl fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Wind fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Collision fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`;return(g,s)=>{const o=t("MermaidResponsive"),d=t("ClientOnly"),n=t("ExampleFrame");return h(),p("div",null,[s[0]||(s[0]=i("h1",{id:"forces-collision",tabindex:"-1"},[e("Forces & Collision "),i("a",{class:"header-anchor",href:"#forces-collision","aria-label":'Permalink to "Forces & Collision"'},"​")],-1)),s[1]||(s[1]=i("p",null,[e("단순한 포물선 낙하를 넘어 자연스러운 연기 흐름, 바람에 흩날리는 불티, 바닥에 부딪혀 튀어 오르는 스파크를 구현하려면 "),i("code",null,"forces"),e(" 와 "),i("code",null,"collision"),e(" 모듈을 함께 사용합니다.")],-1)),s[2]||(s[2]=i("h2",{id:"_1-아키텍처-및-역할",tabindex:"-1"},[e("1. 아키텍처 및 역할 "),i("a",{class:"header-anchor",href:"#_1-아키텍처-및-역할","aria-label":'Permalink to "1. 아키텍처 및 역할"'},"​")],-1)),a(d,null,{default:k(()=>[a(o,{definition:r})]),_:1}),s[3]||(s[3]=l("",5)),a(n,{src:"/RedGPU/examples/3d/particle/forcesAndCollision/"}),s[4]||(s[4]=l("",3)),a(n,{src:"/RedGPU/examples/3d/particle/performance/"}),s[5]||(s[5]=l("",7))])}}});export{f as __pageData,m as default};
