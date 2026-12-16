---
title: RibbonTrail
order: 3
---

<script setup>
const trailGraph = `
    Target["추적 대상 (Mesh · Group3D)"] -->|매 프레임 월드 좌표 샘플링| Ring["링 버퍼 (고정 크기 정점 갱신)"]
    Ring -->|카메라 지향 또는 고정 Up 확장| Trail["RibbonTrail (동적 리본 메쉬)"]
    Trail --> Material["material (텍스처 · UV 스크롤 · 블렌드)"]
    Trail --> Color["colorOverLifetime (1D 색상 LUT)"]

    style Target fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Ring fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Trail fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Material fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Color fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`
</script>

# RibbonTrail

`RibbonTrail` 은 검 끝, 미사일 노즐, 에너지 구체처럼 빠르게 움직이는 3D 오브젝트의 이동 경로를 따라 연속된 리본 메쉬를 실시간으로 그리는 객체입니다.

## 1. 아키텍처 및 역할

<ClientOnly>
  <MermaidResponsive :definition="trailGraph" />
</ClientOnly>

`RibbonTrail` 은 매 프레임 추적 대상(`target`)의 월드 좌표를 샘플링해 링 버퍼에 기록하고, 수명이 지난 꼬리 구간을 자동으로 제거합니다.

- **씬 루트 배치 원칙**: 궤적 포인트가 월드 좌표로 기록되므로, 추적 대상의 자식이 아니라 `scene.addChild(trail)` 로 **씬 루트에 배치**해야 이중 변환이 발생하지 않습니다.
- **폭 테이퍼링 및 방출 제어**: `startWidth` 에서 `endWidth` 로 자연스럽게 가늘어지며, 검기 콤보처럼 특정 구간에서만 궤적을 남기고 싶을 때는 `emitting` 플래그를 켜고 끌 수
  있습니다.
- **텍스처 UV 스크롤**: `trail.material.uvTileX` 와 `uvScrollSpeed` 로 번개, 화염, 먹물 브러시 같은 스트릭 텍스처가 궤적을 따라 흐르도록 연출할 수 있습니다.

## 2. 기본 사용법

추적할 3D 오브젝트를 `trail.target` 에 연결하고 `Scene` 에 추가합니다.

```javascript
const trail = new RedGPU.Display.RibbonTrail(redGPUContext, 128);
trail.target = swordTipMesh;
trail.lifetime = 0.5;
trail.startWidth = 1.2;
trail.endWidth = 0.0;
trail.minVertexDistance = 0.05;

trail.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(
    redGPUContext,
    'assets/particle/ribbon_lightning.png'
);
trail.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE;
trail.material.uvTileX = 2.0;
trail.material.uvScrollSpeed = 3.0;

trail.colorOverLifetime.setGradient([
    { time: 0.0, color: [1.0, 1.0, 1.0, 1.0] },
    { time: 0.3, color: [0.25, 0.88, 1.0, 0.9] },
    { time: 1.0, color: [0.1, 0.2, 0.8, 0.0] },
]);

// 월드 좌표로 기록되므로 반드시 Scene 루트에 추가합니다.
scene.addChild(trail);
```

### 주요 속성 요약

| 속성                          | 기본값        | 설명                                                            |
|:------------------------------|:--------------|:----------------------------------------------------------------|
| **`target`**                  | `null`        | 매 프레임 월드 좌표를 추적할 3D 오브젝트                        |
| **`lifetime`**                | `0.5`         | 각 궤적 포인트가 사라지기까지의 수명 (초)                       |
| **`startWidth` / `endWidth`** | `0.8` / `0.0` | 머리(최신)와 꼬리(소멸) 구간의 리본 폭                          |
| **`minVertexDistance`**       | `0.08`        | 새 포인트를 추가하기 위한 최소 이동 거리                        |
| **`emitting`**                | `true`        | `false` 설정 시 새 포인트 기록만 중단하고 기존 꼬리는 자연 소멸 |
| **`useCameraFacing`**         | `true`        | 리본 면이 항상 카메라를 향하도록 빌보드 정렬                    |

<iframe src="/RedGPU/examples/3d/particle/ribbonTrailTexture/"></iframe>

---

## 관련 예제

- [RibbonTrail 텍스처 비교](/RedGPU/examples/3d/particle/ribbonTrailTexture/)
- [RibbonTrail 실무 시나리오](/RedGPU/examples/3d/particle/ribbonTrail/)

---

## 다음 단계

파티클과 트레일 구성을 마쳤다면, 확장 객체 카테고리로 이동하여 외부 glTF 3D 모델과 인스턴싱, 스프라이트, 3D 텍스트 활용법을 살펴보세요.

- **[확장 객체](../extended-objects/index.md)**
