---
title: ShaderMaterial
description: RedGPU의 ShaderMaterial로 커스텀 WGSL 프래그먼트 셰이더, 유니폼, 텍스처 바인딩을 선언적으로 구성하는 방법을 안내합니다.
order: 4
---

<script setup>
const shaderGraph = `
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
`
</script>

# ShaderMaterial

`PhongMaterial` 이나 `PBRMaterial` 같은 내장 재질로 표현하기 어려운 툰 셰이딩, 홀로그램, 디졸브, 커스텀 반사 같은 특수 효과를 직접 작성하고 싶을 때 `ShaderMaterial` 을
사용합니다.

## 1. 아키텍처 및 역할

<ClientOnly>
  <MermaidResponsive :definition="shaderGraph" />
</ClientOnly>

WebGPU에서 커스텀 셰이더를 바닥부터 짜려면 바인드 그룹 레이아웃, 16바이트 유니폼 정렬, 버텍스 파이프라인, 피킹 패스까지 모두 직접 구성해야 하지만, `ShaderMaterial` 은 이 보일러플레이트를
자동으로 처리합니다.

- **선언적 유니폼 및 텍스처 바인딩**: `uniforms` 와 `textures` 객체를 넘기기만 하면 WGSL 구조체와 `@binding` 슬롯, 기본 샘플러(`<name>Sampler`)가 자동 생성됩니다.
- **프래그먼트 본문 집중**: 전체 셰이더 헤더 대신 `vec4<f32>` 색상을 반환하는 `fragmentBody` 만 작성하면 됩니다.
- **엔진 기능 자동 상속**: 스키닝, 인스턴싱, TAA 모션 벡터, GPU 마우스 피킹 파이프라인이 그대로 유지됩니다.
- **실시간 유니폼 갱신**: 매 프레임 `setUniform()` 으로 힙 메모리 할당 없이 GPU 유니폼 버퍼를 즉시 갱신할 수 있습니다.

## 2. 기본 사용법

`uniforms` 로 전달할 파라미터를 선언하고, `fragmentBody` 안에서 `uniforms.<이름>` 과 `inputData` (`vertexPosition`, `vertexNormal`, `uv`,
`position`), `systemUniforms` 를 사용해 최종 RGBA 색상을 반환합니다.

```javascript
const baseColor = new RedGPU.Color.ColorRGBA(56, 189, 248, 1);

const material = new RedGPU.Material.ShaderMaterial(redGPUContext, {
    uniforms: {
        uTime: 0.0,
        uBaseColor: baseColor,
        uRimPower: 3.0,
    },
    fragmentBody: `
        let N = normalize(inputData.vertexNormal);
        let V = normalize(systemUniforms.camera.cameraPosition - inputData.vertexPosition);
        let rim = pow(1.0 - max(dot(N, V), 0.0), uniforms.uRimPower);
        let scan = sin(inputData.vertexPosition.y * 18.0 - uniforms.uTime * 6.0) * 0.5 + 0.5;
        let color = uniforms.uBaseColor.rgb * (0.4 + rim * 1.2) * (0.7 + scan * 0.3);
        return vec4<f32>(color, clamp(0.25 + rim * 0.75, 0.0, 1.0));
    `,
});
material.transparent = true;

const mesh = new RedGPU.Display.Mesh(
    redGPUContext,
    new RedGPU.Primitive.TorusKnot(redGPUContext),
    material
);
scene.addChild(mesh);

// 렌더 루프에서 시간 유니폼 갱신
renderer.start(redGPUContext, (time) => {
    material.setUniform('uTime', time * 0.001);
});
```

<iframe src="/RedGPU/examples/3d/material/shaderMaterial/hologram/"></iframe>

## 3. 커스텀 텍스처 바인딩

`textures` 옵션에 `BitmapTexture`, `SimplexTexture`, `DataTexture`, `CanvasTexture`, `VideoTexture`, `RenderTargetTexture`
를 그대로 연결할 수 있습니다. 텍스처 이름을 `uNoise` 로 지정하면 WGSL 안에서는 `uNoise` 와 `uNoiseSampler` 가 자동으로 제공됩니다.

```javascript
const noiseTexture = new RedGPU.Resource.SimplexTexture(redGPUContext);

const dissolveMaterial = new RedGPU.Material.ShaderMaterial(redGPUContext, {
    uniforms: {
        uThreshold: 0.45,
        uEdgeColor: [1.0, 0.45, 0.1, 1.0],
    },
    textures: {
        uNoise: noiseTexture,
    },
    fragmentBody: `
        let n = textureSample(uNoise, uNoiseSampler, inputData.uv).r;
        if (n < uniforms.uThreshold) {
            discard;
        }
        let edge = smoothstep(uniforms.uThreshold + 0.08, uniforms.uThreshold, n);
        let color = mix(vec3<f32>(0.25, 0.55, 0.9), uniforms.uEdgeColor.rgb * 2.0, edge);
        return vec4<f32>(color, 1.0);
    `,
});
```

### 주요 내장 입력 변수

| 식별자                                     | 설명                                                      |
|:-------------------------------------------|:----------------------------------------------------------|
| **`inputData.vertexPosition`**             | 프래그먼트의 월드 공간 3D 위치 (`vec3<f32>`)              |
| **`inputData.vertexNormal`**               | 보간된 월드 공간 노멀 벡터 (`vec3<f32>`)                  |
| **`inputData.uv`**                         | 메시의 텍스처 UV 좌표 (`vec2<f32>`)                       |
| **`inputData.position`**                   | 스크린 공간 픽셀 좌표 (`@builtin(position)`, `vec4<f32>`) |
| **`systemUniforms.camera.cameraPosition`** | 현재 카메라의 월드 위치 (`vec3<f32>`)                     |
| **`systemUniforms.resolution`**            | 현재 뷰포트의 가로·세로 해상도 (`vec2<f32>`)              |

---

## 관련 예제

- [Toon Shading](/RedGPU/examples/3d/material/shaderMaterial/toonShading/)
- [Hologram](/RedGPU/examples/3d/material/shaderMaterial/hologram/)
- [Dissolve](/RedGPU/examples/3d/material/shaderMaterial/dissolve/)

---

## 다음 단계

커스텀 셰이더 재질 구성을 마쳤다면, 이제 빛이 물체에 가려져 생기는 그림자 시스템을 살펴보세요.

- **[그림자](./shadow.md)**
