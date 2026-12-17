[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Display](../README.md) / ParticleColorStop

# Interface: ParticleColorStop

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:11](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L11)

`ParticleColorOverLifetimeModule`의 색상/알파 그라디언트 정지점(Stop) 인터페이스입니다.

## Properties

### color

> **color**: \[`number`, `number`, `number`, `number`\]

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:21](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L21)

RGBA 색상 값 (각 채널 `0.0 ~ 1.0`)

***

### time

> **time**: `number`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:16](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L16)

정규화 수명 위치 (`0.0 ~ 1.0`)
