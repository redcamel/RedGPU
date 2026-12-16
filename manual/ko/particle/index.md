---
title: Particle
order: 6.5
---

# 파티클

GPU Compute Shader 기반의 대량 3D 파티클 시뮬레이션(`ParticleEmitter`)과 빠르게 이동하는 오브젝트의 궤적을 그리는 동적 리본 트레일(`RibbonTrail`)을 구성하는 방법을
다룹니다.

## 학습 주제

1. **[ParticleEmitter](./particle-emitter.md)** : GPU 파티클 이미터 생성, 방출 형상, 렌더 모드, 색상 LUT, 플립북, 소프트 파티클 제어
2. **[Forces & Collision](./forces-and-collision.md)** : 3D Curl Noise 난류, `WindManager` 바람장 연동, 바닥 평면 충돌 및 대량 성능 운용
3. **[RibbonTrail](./ribbon-trail.md)** : 이동 오브젝트 추적 리본 트레일, 폭 테이퍼링, 텍스처 UV 스크롤 및 방출 구간 제어

---

## 관련 예제

- [파티클 기본](/RedGPU/examples/3d/particle/basic/)
- [방출 형상 8종](/RedGPU/examples/3d/particle/shape/)
- [Stretched Billboard](/RedGPU/examples/3d/particle/stretchedBillboard/)
- [머티리얼 및 색상 LUT](/RedGPU/examples/3d/particle/particleMaterial/)
- [Flipbook 애니메이션](/RedGPU/examples/3d/particle/flipbook/)
- [Soft Particle](/RedGPU/examples/3d/particle/softParticle/)
- [외력 및 바닥 충돌](/RedGPU/examples/3d/particle/forcesAndCollision/)
- [RibbonTrail 텍스처](/RedGPU/examples/3d/particle/ribbonTrailTexture/)
- [RibbonTrail 시나리오](/RedGPU/examples/3d/particle/ribbonTrail/)
- [대량 성능 벤치마크](/RedGPU/examples/3d/particle/performance/)

---

[다음 단계: ParticleEmitter 배우기](./particle-emitter.md)
