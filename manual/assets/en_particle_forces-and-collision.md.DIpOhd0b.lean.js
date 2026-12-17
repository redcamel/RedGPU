import{D as t,o as p,c as h,k as s,a as i,G as a,w as c,a2 as n}from"./chunks/framework.n5RLHRfo.js";const f=JSON.parse('{"title":"Forces & Collision","description":"Combine the forces and collision modules to build swirling smoke, wind-blown embers, and bouncing sparks that react to the environment.","frontmatter":{"title":"Forces & Collision","order":2},"headers":[],"relativePath":"en/particle/forces-and-collision.md","filePath":"en/particle/forces-and-collision.md","lastUpdated":1797434379000}'),k={name:"en/particle/forces-and-collision.md"},u=Object.assign(k,{setup(g){const o=`
    Sim["GPU Compute Simulation Step"] --> Gravity["Basic Physics (gravity · drag)"]
    Sim --> Curl["3D Curl Noise (Fluid Turbulence)"]
    Sim --> Wind["WindManager Integration (Scene Wind)"]
    Gravity --> Collision["Plane Collision (Bounce · Friction · Life Loss)"]
    Curl --> Collision
    Wind --> Collision

    style Sim fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Gravity fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Curl fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Wind fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Collision fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`;return(E,e)=>{const r=t("MermaidResponsive"),d=t("ClientOnly"),l=t("ExampleFrame");return p(),h("div",null,[e[0]||(e[0]=s("h1",{id:"forces-collision",tabindex:"-1"},[i("Forces & Collision "),s("a",{class:"header-anchor",href:"#forces-collision","aria-label":'Permalink to "Forces & Collision"'},"​")],-1)),e[1]||(e[1]=s("p",null,[i("Combine the "),s("code",null,"forces"),i(" and "),s("code",null,"collision"),i(" modules to build swirling smoke, wind-blown embers, and bouncing sparks that react to the environment.")],-1)),e[2]||(e[2]=s("h2",{id:"_1-architecture-and-role",tabindex:"-1"},[i("1. Architecture and Role "),s("a",{class:"header-anchor",href:"#_1-architecture-and-role","aria-label":'Permalink to "1. Architecture and Role"'},"​")],-1)),a(d,null,{default:c(()=>[a(r,{definition:o})]),_:1}),e[3]||(e[3]=n("",5)),a(l,{src:"/RedGPU/examples/3d/particle/forcesAndCollision/"}),e[4]||(e[4]=n("",3)),a(l,{src:"/RedGPU/examples/3d/particle/performance/"}),e[5]||(e[5]=n("",7))])}}});export{f as __pageData,u as default};
