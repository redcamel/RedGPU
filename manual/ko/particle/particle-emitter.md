---
title: ParticleEmitter
order: 1
---

<script setup>
const emitterGraph = `
    Scene["Scene"] -->|scene.addChild| Emitter["ParticleEmitter (GPU Compute 시뮬레이션)"]
    Emitter --> Emission["emission (방출 속도·버스트)"]
    Emitter --> Shape["shape (8종 방출 형상)"]
    Emitter --> Color["colorOverLifetime (1D 색상 LUT)"]
    Emitter --> Flipbook["flipbook (스프라이트 시트)"]
    Emitter --> Forces["forces / collision (외력·충돌)"]

    style Scene fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Emitter fill:#d4d4d8,stroke:#a1a1aa,color:#18181b,stroke-width:2px
    style Emission fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Shape fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Color fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Flipbook fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
    style Forces fill:#fafafa,stroke:#e4e4e7,color:#71717a,stroke-width:1px
`
</script>

# ParticleEmitter

`ParticleEmitter` 는 불꽃, 연기, 비, 마법 효과처럼 수많은 입자가 동시에 움직이는 연출을 GPU에서 병렬 계산해 그리는 객체입니다. `Mesh` 를 상속하므로 일반 3D 오브젝트와 똑같이
`Scene` 이나 다른 `Group3D` 의 자식으로 바로 추가해 사용할 수 있습니다.

## 1. 아키텍처 및 역할

<ClientOnly>
  <MermaidResponsive :definition="emitterGraph" />
</ClientOnly>

`ParticleEmitter` 는 매 프레임 CPU에서 파티클 좌표를 갱신하지 않고 GPU Compute Shader에서 직접 입자의 위치·속도·수명을 계산합니다.

- **모듈형 제어 구조**: 방출(`emission`), 형상(`shape`), 색상 변화(`colorOverLifetime`), 스프라이트 시트(`flipbook`), 외력(`forces`), 충돌
  (`collision`)이 자동 생성된 하위 모듈로 분리되어 있습니다.
- **3종 렌더 모드**: 카메라를 바라보는 `BILLBOARD`, 속도 방향으로 늘어나는 `STRETCHED_BILLBOARD`, 3D 지오메트리를 입자로 뿌리는 `MESH` 모드를 지원합니다.
- **좌표 공간 선택**: `simulationSpace` 를 `WORLD` 로 두면 이미터가 이동할 때 입자가 꼬리를 남기고, `LOCAL` 로 두면 이미터와 함께 통째로 움직입니다.
- **깊이 경계 페이드**: `softParticleDistance` 를 설정하면 연기나 안개가 바닥·벽과 겹칠 때 생기는 딱딱한 절단선을 부드럽게 녹여줍니다.

## 2. 기본 사용법

`ParticleEmitter` 를 생성한 뒤 방출 속도와 텍스처를 지정하고 `Scene` 에 추가하면 즉시 시뮬레이션이 시작됩니다.

```javascript
const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {
    maxParticles: 5000,
    simulationSpace: RedGPU.Display.PARTICLE_SIMULATION_SPACE.WORLD,
});

emitter.emission.rate = 300;
emitter.lifetimeRange = [1.5, 3.0];
emitter.speedRange = [2.0, 5.0];
emitter.startSizeRange = [0.2, 0.4];
emitter.endSizeRange = [0.02, 0.08];
emitter.gravity = [0, -9.8, 0];
emitter.drag = 0.5;

emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(
    redGPUContext,
    'assets/particle/soft_glow.png'
);

scene.addChild(emitter);

// 폭발처럼 한 번에 대량 방출할 때는 burst()를 호출합니다.
emitter.burst(500);
```

<iframe src="/RedGPU/examples/3d/particle/basic/"></iframe>

## 3. 방출 형상과 렌더 모드

### 방출 형상

`emitter.shape.type` 으로 입자가 태어나는 공간 형태를 `POINT`, `BOX`, `SPHERE`, `HEMISPHERE`, `CONE`, `CIRCLE`, `CYLINDER`, `MESH` 8종
중에서 선택할 수 있습니다. `MESH` 모드에서는 `setSourceGeometry()` 로 전달한 3D 메쉬 표면 전체에서 면적 비례로 균등하게 입자가 방출됩니다.

```javascript
emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
emitter.shape.radius = 0.5;
emitter.shape.angle = 30;

// 3D 지오메트리 표면에서 방출할 경우
// emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.MESH;
// emitter.shape.setSourceGeometry(new RedGPU.Primitive.Torus(redGPUContext, 3, 0.8));
```

### 렌더 모드

```javascript
// 스파크·빗줄기처럼 속도 방향으로 늘어나는 빌보드
emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;
emitter.stretchLengthScale = 0.6;
emitter.stretchSpeedScale = 0.3;

// 파편·눈송이처럼 3D 메쉬를 입자로 사용
// emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.MESH;
// emitter.geometry = new RedGPU.Primitive.Box(redGPUContext);
```

## 4. 색상 LUT, 블렌드 모드, 플립북, 소프트 파티클

- **수명별 색상 변화**: `colorOverLifetime.setGradient()` 에 정규화 수명(`0.0 ~ 1.0`)별 RGBA 정지점을 지정하면 1D **색상 LUT**(Lookup Table)가 자동
  생성됩니다.
- **블렌드 모드**: `emitter.material.blendMode` 로 `ADDITIVE`(불꽃·발광), `PREMULTIPLIED`(불꽃에서 연기로 전환), `ALPHA`(불투명 연기·먼지)를 전환합니다.
- **플립북 애니메이션**: `emitter.flipbook.set(4, 4, true)` 처럼 가로·세로 타일 수와 인접 프레임 블렌딩 여부를 지정해 폭발·번개 시트를 재생합니다.
- **소프트 파티클**: `emitter.softParticleDistance = 2.0` 처럼 양수 값을 주면 씬 깊이 버퍼와 비교해 지형·벽과의 경계를 부드럽게 페이드합니다.

```javascript
emitter.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE;

emitter.colorOverLifetime.setGradient([
    { time: 0.0, color: [1.0, 0.98, 0.85, 1.0] },
    { time: 0.35, color: [1.0, 0.55, 0.12, 0.85] },
    { time: 1.0, color: [0.3, 0.05, 0.02, 0.0] },
]);

// 4x4 스프라이트 시트 + 프레임 블렌딩
emitter.flipbook.set(4, 4, true);

// 지형·벽 교차 경계 페이드 거리
emitter.softParticleDistance = 1.5;
```

---

## 관련 예제

- [파티클 기본](/RedGPU/examples/3d/particle/basic/)
- [방출 형상 8종](/RedGPU/examples/3d/particle/shape/)
- [Stretched Billboard](/RedGPU/examples/3d/particle/stretchedBillboard/)
- [머티리얼 및 색상 LUT](/RedGPU/examples/3d/particle/particleMaterial/)
- [Flipbook 애니메이션](/RedGPU/examples/3d/particle/flipbook/)
- [Soft Particle](/RedGPU/examples/3d/particle/softParticle/)

---

## 다음 단계

기본 이미터와 외형 제어를 익혔다면, 이제 3D 난류·바람장 연동과 바닥 충돌 물리 설정을 살펴보세요.

- **[Forces & Collision](./forces-and-collision.md)**
