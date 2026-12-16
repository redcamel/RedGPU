---
title: Forces & Collision
order: 2
---

<script setup>
const forcesGraph = `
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
`
</script>

# Forces & Collision

단순한 포물선 낙하를 넘어 자연스러운 연기 흐름, 바람에 흩날리는 불티, 바닥에 부딪혀 튀어 오르는 스파크를 구현하려면 `forces` 와 `collision` 모듈을 함께 사용합니다.

## 1. 아키텍처 및 역할

<ClientOnly>
  <MermaidResponsive :definition="forcesGraph" />
</ClientOnly>

외력과 충돌 판정은 모두 GPU Compute Shader 내부에서 파티클마다 병렬 실행되므로 수만 개 이상의 입자에도 CPU 부담이 거의 없습니다.

- **3D Curl Noise**: 입자가 한 곳에 뭉치지 않고 유체처럼 휘감기며 흐르는 비압축성 난류를 생성합니다.
- **전역 바람장 연동**: `scene.windManager` 의 풍향·풍속·강도를 그대로 전달받아 식생·수면과 동일한 방향으로 입자가 날립니다.
- **바닥 평면 충돌**: 지정한 Y 높이(`planeY`)에 닿은 입자의 속도를 반사하고 마찰과 수명 감쇠를 적용합니다.

## 2. 외력과 충돌 설정

```javascript
// 1. 씬 전역 바람장 활성화
scene.windManager.enabled = true;
scene.windManager.directionAngle = 25;
scene.windManager.strength = 5.0;

// 2. 3D Curl Noise 및 바람장 연동
emitter.forces.curlNoiseStrength = 2.4;
emitter.forces.curlNoiseFrequency = 0.3;
emitter.forces.curlNoiseScrollSpeed = 0.5;
emitter.forces.useWind = true;
emitter.forces.windMultiplier = 1.5;

// 3. 바닥 평면 충돌 (반발·마찰·수명 감쇠)
emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
emitter.collision.planeY = 0.05;
emitter.collision.bounce = 0.6;
emitter.collision.friction = 0.2;
emitter.collision.lifeLoss = 0.12;
```

| 모듈            | 주요 속성                        | 설명                                                   |
|:----------------|:---------------------------------|:-------------------------------------------------------|
| **`forces`**    | `curlNoiseStrength`              | 난류 가속도 강도 (`0` 이면 비활성화)                   |
| **`forces`**    | `curlNoiseFrequency`             | 소용돌이 공간 주파수 (클수록 촘촘한 흐름)              |
| **`forces`**    | `useWind`, `windMultiplier`      | `scene.windManager` 연동 여부 및 반응 배율             |
| **`collision`** | `mode`, `planeY`                 | 충돌 모드(`NONE` / `PLANE`) 및 바닥 Y 높이             |
| **`collision`** | `bounce`, `friction`, `lifeLoss` | 반발 계수, 수평 마찰, 충돌 시 수명 감소 비율 (`0 ~ 1`) |

<iframe src="/RedGPU/examples/3d/particle/forcesAndCollision/"></iframe>

## 3. 대량 파티클 성능 운용

`ParticleEmitter` 는 하나의 GPU 디바이스에서 모든 이미터가 동일한 Compute Pipeline을 공유하므로, 수만~수십만 개 규모의 파티클이나 다중 이미터를 구성할 때도 효율적으로 동작합니다.

- **`maxParticles` 적정 설정**: 실제 동시에 살아있는 입자 수(`emission.rate × maxLifetime`)에 맞춰 `maxParticles` 를 여유분만 두고 지정하면 불필요한 정점
  처리를 줄일 수 있습니다.
- **Curl Noise 사용 시 주의**: `curlNoiseStrength` 가 `0` 이면 난류 계산 분기를 건너뛰므로, 단순 낙하·폭발 효과에서는 `0` 으로 두는 편이 유리합니다.

<iframe src="/RedGPU/examples/3d/particle/performance/"></iframe>

---

## 관련 예제

- [외력 및 바닥 충돌](/RedGPU/examples/3d/particle/forcesAndCollision/)
- [대량 성능 벤치마크](/RedGPU/examples/3d/particle/performance/)

---

## 다음 단계

입자 기반 파티클을 마쳤다면, 이제 검기나 미사일 궤적처럼 연속된 리본 메쉬를 실시간 생성하는 `RibbonTrail` 을 살펴보세요.

- **[RibbonTrail](./ribbon-trail.md)**
