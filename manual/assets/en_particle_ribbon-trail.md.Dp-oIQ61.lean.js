import{D as s,o as h,c as p,a2 as a,G as e,w as d}from"./chunks/framework.n5RLHRfo.js";const g=JSON.parse('{"title":"RibbonTrail","description":"RibbonTrail generates a continuous, real-time ribbon mesh along the path of a moving 3D object such as a sword tip, missile nozzle, or energy orb.","frontmatter":{"title":"RibbonTrail","order":3},"headers":[],"relativePath":"en/particle/ribbon-trail.md","filePath":"en/particle/ribbon-trail.md","lastUpdated":1797434379000}'),o={name:"en/particle/ribbon-trail.md"},y=Object.assign(o,{setup(k){const t=`
    Target["Target Object (Mesh · Group3D)"] -->|Sample world position each frame| Ring["Ring Buffer (Fixed-size vertex updates)"]
    Ring -->|Camera-facing or fixed-up expansion| Trail["RibbonTrail (Dynamic Ribbon Mesh)"]
    Trail --> Material["material (Texture · UV Scroll · Blend)"]
    Trail --> Color["colorOverLifetime (1D Color LUT)"]

    style Target fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Ring fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Trail fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Material fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Color fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`;return(c,i)=>{const l=s("MermaidResponsive"),n=s("ClientOnly"),r=s("ExampleFrame");return h(),p("div",null,[i[0]||(i[0]=a("",3)),e(n,null,{default:d(()=>[e(l,{definition:t})]),_:1}),i[1]||(i[1]=a("",7)),e(r,{src:"/RedGPU/examples/3d/particle/ribbonTrailTexture/"}),i[2]||(i[2]=a("",7))])}}});export{g as __pageData,y as default};
