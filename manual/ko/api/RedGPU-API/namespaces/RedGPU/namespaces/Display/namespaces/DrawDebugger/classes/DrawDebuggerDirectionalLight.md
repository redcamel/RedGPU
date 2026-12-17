[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [DrawDebugger](../README.md) / DrawDebuggerDirectionalLight

# Class: DrawDebuggerDirectionalLight

Defined in: [src/display/drawDebugger/light/DrawDebuggerDirectionalLight.ts:32](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/DrawDebuggerDirectionalLight.ts#L32)

직사광(`DirectionalLight`)의 조사 방향 벡터를 3D 공간에 시각화하는 디버거 클래스입니다.

::: warning
이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
:::

***

### Example
```typescript
// DirectionalLight의 enableDebugger 프로퍼티를 통해 활성화합니다.
directionalLight.enableDebugger = true;
```

## See

- [DirectionalLight example](https://redcamel.github.io/RedGPU/examples/3d/light/directionalLight/)
 - [DrawDebugger basic example](https://redcamel.github.io/RedGPU/examples/3d/drawDebugger/basic/)

## Extends

- [`ADrawDebuggerLight`](ADrawDebuggerLight.md)\<[`DirectionalLight`](../../../../Light/classes/DirectionalLight.md)\>

## Constructors



***

### Constructor

> **new DrawDebuggerDirectionalLight**(`redGPUContext`, `target`): `DrawDebuggerDirectionalLight`

Defined in: [src/display/drawDebugger/light/DrawDebuggerDirectionalLight.ts:50](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/DrawDebuggerDirectionalLight.ts#L50)

`DrawDebuggerDirectionalLight` 인스턴스를 생성합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../../../Context/classes/RedGPUContext.md) | RedGPUContext 인스턴스 |
| `target` | [`DirectionalLight`](../../../../Light/classes/DirectionalLight.md) | 디버깅할 대상 직사광 객체 |

#### Returns

`DrawDebuggerDirectionalLight`

#### Overrides

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`constructor`](ADrawDebuggerLight.md#constructor)

## Accessors



## Methods



***

### render()

> **render**(`renderViewStateData`): `void`

Defined in: [src/display/drawDebugger/light/DrawDebuggerDirectionalLight.ts:62](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/DrawDebuggerDirectionalLight.ts#L62)

직사광 디버그 가이드와 아이콘 레이블을 렌더링합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `renderViewStateData` | [`RenderViewStateData`](../../CoreView/classes/RenderViewStateData.md) | 현재 뷰의 렌더링 상태 데이터 |

#### Returns

`void`

#### Overrides

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`render`](ADrawDebuggerLight.md#render)

***

## 상속받은 속성

<details>
<summary>상속받은 속성 보기 (클릭하여 확장)</summary>

### antialiasingManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **antialiasingManager**(): [`AntialiasingManager`](../../../../Antialiasing/classes/AntialiasingManager.md)

Defined in: [src/base/RedGPUObject.ts:80](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L80)

안티앨리어싱 설정을 관리하는 `AntialiasingManager` 인스턴스를 반환합니다.

##### Returns

[`AntialiasingManager`](../../../../Antialiasing/classes/AntialiasingManager.md)

`AntialiasingManager` 인스턴스

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`antialiasingManager`](ADrawDebuggerLight.md#antialiasingmanager)

***

***

### commandEncoderManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **commandEncoderManager**(): [`CommandEncoderManager`](../../../../CommandEncoderManager/classes/CommandEncoderManager.md)

Defined in: [src/base/RedGPUObject.ts:92](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L92)

WebGPU 커맨드 인코딩을 관리하는 `CommandEncoderManager` 인스턴스를 반환합니다.

##### Returns

[`CommandEncoderManager`](../../../../CommandEncoderManager/classes/CommandEncoderManager.md)

`CommandEncoderManager` 인스턴스

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`commandEncoderManager`](ADrawDebuggerLight.md#commandencodermanager)

***

***

### gpuDevice

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **gpuDevice**(): `GPUDevice`

Defined in: [src/base/RedGPUObject.ts:56](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L56)

컨텍스트에 할당된 논리적 WebGPU 디바이스(`GPUDevice`)를 반환합니다.

##### Returns

`GPUDevice`

`GPUDevice` 인스턴스

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`gpuDevice`](ADrawDebuggerLight.md#gpudevice)

***

***

### instanceId

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **instanceId**(): `number`

Defined in: [src/base/BaseObject.ts:36](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/BaseObject.ts#L36)

클래스별로 순차 부여되는 고유 인스턴스 번호를 반환합니다.

##### Returns

`number`

클래스별 고유 인스턴스 번호

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`instanceId`](ADrawDebuggerLight.md#instanceid)

***

***

### label

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **label**(): [`TextField3D`](../../../classes/TextField3D.md)

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:110](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L110)

조명 위치를 표시하는 3D 텍스트 레이블 객체를 반환합니다.

##### Returns

[`TextField3D`](../../../classes/TextField3D.md)

3D 텍스트 레이블 객체

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`label`](ADrawDebuggerLight.md#label)

***

***

### lightDebugMesh

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **lightDebugMesh**(): [`Mesh`](../../../classes/Mesh.md)

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:122](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L122)

조명 가이드를 그리는 디버그 메시 객체를 반환합니다.

##### Returns

[`Mesh`](../../../classes/Mesh.md)

조명 디버그 메시 객체

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`lightDebugMesh`](ADrawDebuggerLight.md#lightdebugmesh)

***

***

### name

#### Get Signature

> **get** **name**(): `string`

Defined in: [src/base/BaseObject.ts:63](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/BaseObject.ts#L63)

객체의 이름을 반환하거나 설정합니다. 미설정 시 기본 이름(`ClassName Instance N`)을 반환합니다.

##### Returns

`string`

객체 이름 문자열

#### Set Signature

> **set** **name**(`value`): `void`

Defined in: [src/base/BaseObject.ts:70](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/BaseObject.ts#L70)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` |

##### Returns

`void`

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`name`](ADrawDebuggerLight.md#name)

***

***

### redGPUContext

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **redGPUContext**(): [`RedGPUContext`](../../../../Context/classes/RedGPUContext.md)

Defined in: [src/base/RedGPUObject.ts:44](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L44)

바인딩된 `RedGPUContext` 인스턴스를 반환합니다.

##### Returns

[`RedGPUContext`](../../../../Context/classes/RedGPUContext.md)

`RedGPUContext` 인스턴스

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`redGPUContext`](ADrawDebuggerLight.md#redgpucontext)

***

***

### resourceManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **resourceManager**(): [`ResourceManager`](../../../../Resource/namespaces/Core/classes/ResourceManager.md)

Defined in: [src/base/RedGPUObject.ts:68](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L68)

전역 GPU 리소스를 관리하는 `ResourceManager` 인스턴스를 반환합니다.

##### Returns

[`ResourceManager`](../../../../Resource/namespaces/Core/classes/ResourceManager.md)

`ResourceManager` 인스턴스

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`resourceManager`](ADrawDebuggerLight.md#resourcemanager)

***

***

### target

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **target**(): `T`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:98](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L98)

디버깅 대상 조명 객체를 반환합니다.

##### Returns

`T`

대상 조명 객체

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`target`](ADrawDebuggerLight.md#target)

***

***

### uuid

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **uuid**(): `string`

Defined in: [src/base/BaseObject.ts:48](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/BaseObject.ts#L48)

객체의 고유 식별자(UUID)를 반환합니다.

##### Returns

`string`

객체의 UUID 문자열

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`uuid`](ADrawDebuggerLight.md#uuid)

</details>


***

## 상속받은 메서드

<details>
<summary>상속받은 메서드 보기 (클릭하여 확장)</summary>

### beginLines()

> **beginLines**(): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:130](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L130)

선분 정점 기록 커서를 초기화합니다. (Zero-GC)

#### Returns

`void`

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`beginLines`](ADrawDebuggerLight.md#beginlines)

***

***

### destroy()

> **destroy**(): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:247](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L247)

조명 디버거의 메시, 레이블 및 GPU 리소스를 파괴합니다.

#### Returns

`void`

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`destroy`](ADrawDebuggerLight.md#destroy)

***

***

### flushLines()

> **flushLines**(): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:225](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L225)

기록된 선분 데이터를 GPU 정점 버퍼로 업로드하고 미사용 잔여 구간을 0으로 퇴화 패딩합니다.

#### Returns

`void`

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`flushLines`](ADrawDebuggerLight.md#flushlines)

***

***

### pushRing()

> **pushRing**(`cx`, `cy`, `cz`, `ax`, `ay`, `az`, `bx`, `by`, `bz`, `radius`, `segments`): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:195](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L195)

중심점과 두 직교 기저 벡터로 정의된 평면 위에 원형 와이어프레임 링을 기록합니다. (Zero-GC)

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `cx` | `number` | 중심 X / |
| `cy` | `number` | 중심 Y / |
| `cz` | `number` | 중심 Z / |
| `ax` | `number` | 첫 번째 기저 벡터 X / |
| `ay` | `number` | 첫 번째 기저 벡터 Y / |
| `az` | `number` | 첫 번째 기저 벡터 Z / |
| `bx` | `number` | 두 번째 기저 벡터 X / |
| `by` | `number` | 두 번째 기저 벡터 Y / |
| `bz` | `number` | 두 번째 기저 벡터 Z / |
| `radius` | `number` | 링 반지름 / |
| `segments` | `number` | 원 분할 세그먼트 수 / |

#### Returns

`void`

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`pushRing`](ADrawDebuggerLight.md#pushring)

***

***

### pushSegment()

> **pushSegment**(`x0`, `y0`, `z0`, `x1`, `y1`, `z1`): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:145](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L145)

두 3D 좌표를 잇는 선분 1개를 정점 버퍼에 직접 기록합니다. (Zero-GC)

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x0` | `number` | 시작점 X 좌표 / |
| `y0` | `number` | 시작점 Y 좌표 / |
| `z0` | `number` | 시작점 Z 좌표 / |
| `x1` | `number` | 끝점 X 좌표 / |
| `y1` | `number` | 끝점 Y 좌표 / |
| `z1` | `number` | 끝점 Z 좌표 / |

#### Returns

`void`

#### Inherited from

[`ADrawDebuggerLight`](ADrawDebuggerLight.md).[`pushSegment`](ADrawDebuggerLight.md#pushsegment)

***

</details>
