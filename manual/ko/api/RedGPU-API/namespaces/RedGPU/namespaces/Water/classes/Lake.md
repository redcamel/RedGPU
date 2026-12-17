[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Water](../README.md) / Lake

# Class: Lake

Defined in: [src/water/Lake.ts:39](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L39)

실시간 파동 및 객체 상호작용 물결을 표현하는 호수 수면 메시 클래스입니다.

***

### Example
```typescript
const lake = new RedGPU.Water.Lake(redGPUContext);
scene.addWater(lake);
```

<ExampleFrame src="https://redcamel.github.io/RedGPU/examples/3d/water/lake/basicLake/" />

## See

- [Basic lake example](https://redcamel.github.io/RedGPU/examples/3d/water/lake/basicLake/)
 - [Lake material example](https://redcamel.github.io/RedGPU/examples/3d/water/lake/lakeMaterial/)
 - [Multi lake example](https://redcamel.github.io/RedGPU/examples/3d/water/lake/multiLake/)
 - [Lake interaction example](https://redcamel.github.io/RedGPU/examples/3d/water/lake/interaction/)
 - [Character walking example](https://redcamel.github.io/RedGPU/examples/3d/water/lake/characterWalking/)
 - [Lake with landscape example](https://redcamel.github.io/RedGPU/examples/3d/water/lake/lakeWithLandscape/)

## Extends

- [`Mesh`](../../Display/classes/Mesh.md)

## Constructors



***

### Constructor

> **new Lake**(`redGPUContext`, `width?`, `height?`, `widthSegments?`, `heightSegments?`): `Lake`

Defined in: [src/water/Lake.ts:94](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L94)

`Lake` 인스턴스를 생성합니다.

#### Example
```typescript
const lake = new RedGPU.Water.Lake(redGPUContext, 100, 100, 64, 64);
```

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../Context/classes/RedGPUContext.md) | `undefined` | `RedGPUContext` 인스턴스 |
| `width?` | `number` | `100` | 호수 가로 크기 (기본값: `100`) |
| `height?` | `number` | `100` | 호수 세로 크기 (기본값: `100`) |
| `widthSegments?` | `number` | `64` | 가로 방향 세그먼트 수 (기본값: `64`) |
| `heightSegments?` | `number` | `64` | 세로 방향 세그먼트 수 (기본값: `64`) |

#### Returns

`Lake`

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`constructor`](../../Display/classes/Mesh.md#constructor)

## Properties



## Accessors



***

### geometry

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **geometry**(): [`Ground`](../../Primitive/classes/Ground.md)

Defined in: [src/water/Lake.ts:234](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L234)

호수 수면의 `Ground` 지오메트리 인스턴스를 반환합니다.

##### Returns

[`Ground`](../../Primitive/classes/Ground.md)

`Ground` 지오메트리 인스턴스

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`geometry`](../../Display/classes/Mesh.md#geometry)

***

***

### interactionEnabled

#### Get Signature

> **get** **interactionEnabled**(): `boolean`

Defined in: [src/water/Lake.ts:210](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L210)

수면 상호작용 시뮬레이션 활성화 여부입니다. (기본값: `true`)

##### Returns

`boolean`

상호작용 활성화 여부

#### Set Signature

> **set** **interactionEnabled**(`value`): `void`

Defined in: [src/water/Lake.ts:189](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L189)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

***

***

### interactionFollowTarget

#### Get Signature

> **get** **interactionFollowTarget**(): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/water/Lake.ts:185](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L185)

상호작용 시뮬레이션 중심이 추적할 대상 메시입니다. `null`이면 호수 중심을 기준으로 동작합니다.

##### Returns

[`Mesh`](../../Display/classes/Mesh.md)

추적 대상 `Mesh` 또는 `null`

#### Set Signature

> **set** **interactionFollowTarget**(`target`): `void`

Defined in: [src/water/Lake.ts:173](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L173)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `target` | [`Mesh`](../../Display/classes/Mesh.md) |

##### Returns

`void`

***

***

### isWater

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **isWater**(): `boolean`

Defined in: [src/water/Lake.ts:135](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L135)

수면 객체 여부를 반환합니다.

##### Returns

`boolean`

수면 객체 여부 (`true`)

***

***

### material

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **material**(): [`LakeMaterial`](../namespaces/LakeCore/classes/LakeMaterial.md)

Defined in: [src/water/Lake.ts:222](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L222)

호수 수면에 적용된 `LakeMaterial` 인스턴스를 반환합니다.

##### Returns

[`LakeMaterial`](../namespaces/LakeCore/classes/LakeMaterial.md)

`LakeMaterial` 인스턴스

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`material`](../../Display/classes/Mesh.md#material)

***

***

### rippleDamping

#### Get Signature

> **get** **rippleDamping**(): `number`

Defined in: [src/water/Lake.ts:262](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L262)

상호작용 물결의 감쇠율입니다. (기본값: `0.012`)

##### Returns

`number`

물결 감쇠율

#### Set Signature

> **set** **rippleDamping**(`value`): `void`

Defined in: [src/water/Lake.ts:266](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L266)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

***

### rippleNormalStrength

#### Get Signature

> **get** **rippleNormalStrength**(): `number`

Defined in: [src/water/Lake.ts:278](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L278)

상호작용 물결의 노멀 강도입니다. (기본값: `1.0`)

##### Returns

`number`

물결 노멀 강도

#### Set Signature

> **set** **rippleNormalStrength**(`value`): `void`

Defined in: [src/water/Lake.ts:282](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L282)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

***

### rippleWaveSpeed

#### Get Signature

> **get** **rippleWaveSpeed**(): `number`

Defined in: [src/water/Lake.ts:246](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L246)

상호작용 물결의 전파 속도입니다. (기본값: `0.32`)

##### Returns

`number`

물결 전파 속도

#### Set Signature

> **set** **rippleWaveSpeed**(`value`): `void`

Defined in: [src/water/Lake.ts:250](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L250)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

***

### waterLevel

#### Get Signature

> **get** **waterLevel**(): `number`

Defined in: [src/water/Lake.ts:297](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L297)

호수 수면의 월드 Y 좌표(`this.y`)입니다.

##### Returns

`number`

수면 높이 Y 좌표

#### Set Signature

> **set** **waterLevel**(`value`): `void`

Defined in: [src/water/Lake.ts:301](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L301)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

***

### waveAmplitude

#### Get Signature

> **get** **waveAmplitude**(): `number`

Defined in: [src/water/Lake.ts:152](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L152)

정점 파동의 진폭입니다. (최소값: `0`, 기본값: `0.025`)

##### Returns

`number`

정점 파동 진폭

#### Set Signature

> **set** **waveAmplitude**(`value`): `void`

Defined in: [src/water/Lake.ts:139](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L139)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

***

### waveWavelength

#### Get Signature

> **get** **waveWavelength**(): `number`

Defined in: [src/water/Lake.ts:169](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L169)

정점 파동의 파장입니다. (최소값: `0.1`, 기본값: `16.0`)

##### Returns

`number`

정점 파동 파장

#### Set Signature

> **set** **waveWavelength**(`value`): `void`

Defined in: [src/water/Lake.ts:156](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L156)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

## Methods



***

### createCustomMeshVertexShaderModule()

> **createCustomMeshVertexShaderModule**(): `GPUShaderModule`

Defined in: [src/water/Lake.ts:333](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L333)

호수 정점 셰이더 모듈을 생성합니다.

#### Returns

`GPUShaderModule`

생성된 `GPUShaderModule`

#### Overrides

`Mesh.createCustomMeshVertexShaderModule`

***

***

### destroy()

> **destroy**(): `void`

Defined in: [src/water/Lake.ts:347](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L347)

`Lake` 인스턴스와 내부 GPU 리소스를 해제합니다.

#### Returns

`void`

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`destroy`](../../Display/classes/Mesh.md#destroy)

***

***

### render()

> **render**(`renderViewStateData`): `void`

Defined in: [src/water/Lake.ts:313](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L313)

수면 상호작용을 갱신하고 호수 메시를 렌더링합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `renderViewStateData` | [`RenderViewStateData`](../../Display/namespaces/CoreView/classes/RenderViewStateData.md) | 현재 뷰의 렌더 상태 데이터 |

#### Returns

`void`

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`render`](../../Display/classes/Mesh.md#render)

***

***

## 상속받은 속성

<details>
<summary>상속받은 속성 보기 (클릭하여 확장)</summary>

### \_geometry

> **\_geometry**: [`Geometry`](../../../classes/Geometry.md) \| [`Primitive`](../../Primitive/namespaces/Core/classes/Primitive.md)

Defined in: [src/display/mesh/Mesh.ts:304](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L304)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`_geometry`](../../Display/classes/Mesh.md#_geometry)

***

***

### \_material

> **\_material**: `any`

Defined in: [src/display/mesh/Mesh.ts:282](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L282)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`_material`](../../Display/classes/Mesh.md#_material)

***

***

### animationInfo

> **animationInfo**: `object`

Defined in: [src/display/mesh/core/MeshBase.ts:42](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L42)

GLTF 모프, 스킨 및 클립 애니메이션 정보입니다.

#### animationsList

> **animationsList**: [`ClipAnimState`](../../../classes/ClipAnimState.md)[]

#### jointBuffer

> **jointBuffer**: [`IndexBuffer`](../../Resource/classes/IndexBuffer.md)

#### morphInfo

> **morphInfo**: `MorphInfo_GLTF`

#### skinInfo

> **skinInfo**: `ParsedSkinInfo_GLTF`

#### weightBuffer

> **weightBuffer**: [`VertexBuffer`](../../Resource/classes/VertexBuffer.md)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`animationInfo`](../../Display/classes/Mesh.md#animationinfo)

***

***

### castShadow

> **castShadow**: `boolean` = `false`

Defined in: [src/display/mesh/Mesh.ts:100](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L100)

그림자 캐스팅 여부

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`castShadow`](../../Display/classes/Mesh.md#castshadow)

***

***

### dirtyLOD

> **dirtyLOD**: `boolean` = `false`

Defined in: [src/display/mesh/Mesh.ts:105](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L105)

LOD 정보 변경 필요 여부

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`dirtyLOD`](../../Display/classes/Mesh.md#dirtylod)

***

***

### dirtyOpacity

> **dirtyOpacity**: `boolean` = `true`

Defined in: [src/display/mesh/core/MeshBase.ts:74](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L74)

불투명도(Opacity) 갱신이 필요한지 여부입니다.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`dirtyOpacity`](../../Display/classes/Mesh.md#dirtyopacity)

***

***

### dirtyPipeline

> **dirtyPipeline**: `boolean` = `true`

Defined in: [src/display/mesh/core/MeshBase.ts:64](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L64)

렌더 파이프라인 갱신이 필요한지 여부입니다.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`dirtyPipeline`](../../Display/classes/Mesh.md#dirtypipeline)

***

***

### dirtyTransform

> **dirtyTransform**: `boolean` = `true`

Defined in: [src/display/mesh/core/MeshBase.ts:69](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L69)

트랜스폼 행렬 갱신이 필요한지 여부입니다.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`dirtyTransform`](../../Display/classes/Mesh.md#dirtytransform)

***

***

### gltfLoaderInfo

> **gltfLoaderInfo**: [`GLTFLoader`](../../../classes/GLTFLoader.md)

Defined in: [src/display/mesh/core/MeshBase.ts:59](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L59)

이 객체를 로드한 GLTFLoader 인스턴스 정보입니다.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`gltfLoaderInfo`](../../Display/classes/Mesh.md#gltfloaderinfo)

***

***

### gpuRenderInfo

> **gpuRenderInfo**: [`VertexGPURenderInfo`](../../Display/namespaces/CoreMesh/classes/VertexGPURenderInfo.md)

Defined in: [src/display/mesh/core/MeshBase.ts:37](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L37)

GPU 버텍스 렌더링 정보 객체입니다.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`gpuRenderInfo`](../../Display/classes/Mesh.md#gpurenderinfo)

***

***

### isInstanceofMesh

> **isInstanceofMesh**: `boolean`

Defined in: [src/display/mesh/Mesh.ts:57](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L57)

Mesh 인스턴스 여부 판별 식별자

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`isInstanceofMesh`](../../Display/classes/Mesh.md#isinstanceofmesh)

***

***

### localMatrix

> **localMatrix**: [`mat4`](../../Math/type-aliases/mat4.md)

Defined in: [src/display/mesh/core/MeshBase.ts:84](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L84)

부모 기준 로컬 변환 행렬입니다.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`localMatrix`](../../Display/classes/Mesh.md#localmatrix)

***

***

### modelMatrix

> **modelMatrix**: [`mat4`](../../Math/type-aliases/mat4.md)

Defined in: [src/display/mesh/core/MeshBase.ts:79](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L79)

월드 변환이 적용된 모델 행렬입니다.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`modelMatrix`](../../Display/classes/Mesh.md#modelmatrix)

***

***

### normalModelMatrix

> **normalModelMatrix**: [`mat4`](../../Math/type-aliases/mat4.md)

Defined in: [src/display/mesh/core/MeshBase.ts:89](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L89)

법선 벡터 변환에 사용되는 노멀 모델 행렬입니다.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`normalModelMatrix`](../../Display/classes/Mesh.md#normalmodelmatrix)

***

***

### passFrustumCulling

> **passFrustumCulling**: `boolean` = `true`

Defined in: [src/display/mesh/Mesh.ts:110](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L110)

프러스텀 컬링 통과 여부

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`passFrustumCulling`](../../Display/classes/Mesh.md#passfrustumculling)

***

***

### receiveShadow

> **receiveShadow**: `boolean`

Defined in: [src/display/mesh/Mesh.ts:46](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L46)

그림자 수신 여부

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`receiveShadow`](../../Display/classes/Mesh.md#receiveshadow)

***

***

### useDisplacementTexture

> **useDisplacementTexture**: `boolean`

Defined in: [src/display/mesh/Mesh.ts:52](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L52)

변위 텍스처(Displacement Texture) 사용 여부

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`useDisplacementTexture`](../../Display/classes/Mesh.md#usedisplacementtexture)

***

### boundingAABB

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **boundingAABB**(): [`AABB`](../../Bound/classes/AABB.md)

Defined in: [src/display/mesh/Mesh.ts:754](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L754)

AABB(Axis-Aligned Bounding Box) 정보를 반환합니다. (Zero-GC 인플레이스 재사용)

##### Returns

[`AABB`](../../Bound/classes/AABB.md)

계산된 AABB 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`boundingAABB`](../../Display/classes/Mesh.md#boundingaabb)

***

***

### boundingOBB

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **boundingOBB**(): [`OBB`](../../Bound/classes/OBB.md)

Defined in: [src/display/mesh/Mesh.ts:739](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L739)

OBB(Oriented Bounding Box) 정보를 반환합니다.

##### Returns

[`OBB`](../../Bound/classes/OBB.md)

계산된 OBB 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`boundingOBB`](../../Display/classes/Mesh.md#boundingobb)

***

***

### children

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **children**(): [`Mesh`](../../Display/classes/Mesh.md)[]

Defined in: [src/display/mesh/core/Object3DContainer.ts:74](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L74)

자식 객체 배열을 반환합니다.

##### Returns

[`Mesh`](../../Display/classes/Mesh.md)[]

자식 Mesh 배열 (`Mesh[]`)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`children`](../../Display/classes/Mesh.md#children)

***

***

### combinedBoundingAABB

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **combinedBoundingAABB**(): [`AABB`](../../Bound/classes/AABB.md)

Defined in: [src/display/mesh/Mesh.ts:774](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L774)

자식 객체들을 포함한 통합 AABB 정보를 반환합니다.

##### Returns

[`AABB`](../../Bound/classes/AABB.md)

통합된 AABB 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`combinedBoundingAABB`](../../Display/classes/Mesh.md#combinedboundingaabb)

***

***

### currentShaderModuleName

#### Get Signature

> **get** **currentShaderModuleName**(): `string`

Defined in: [src/display/mesh/core/MeshBase.ts:121](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L121)

현재 적용된 버텍스 셰이더 모듈의 이름을 가져오거나 설정합니다.

##### Returns

`string`

현재 버텍스 셰이더 모듈 이름

#### Set Signature

> **set** **currentShaderModuleName**(`value`): `void`

Defined in: [src/display/mesh/core/MeshBase.ts:125](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L125)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`currentShaderModuleName`](../../Display/classes/Mesh.md#currentshadermodulename)

***

***

### depthStencilState

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **depthStencilState**(): [`DepthStencilState`](../../RenderState/classes/DepthStencilState.md)

Defined in: [src/display/mesh/core/MeshBase.ts:149](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L149)

객체의 깊이/스텐실 렌더링 상태(`DepthStencilState`)를 반환합니다.

##### Returns

[`DepthStencilState`](../../RenderState/classes/DepthStencilState.md)

DepthStencilState 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`depthStencilState`](../../Display/classes/Mesh.md#depthstencilstate)

***

***

### drawBufferManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **drawBufferManager**(): `DrawBufferManager`

Defined in: [src/display/mesh/Mesh.ts:237](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L237)

드로우 버퍼 매니저를 반환합니다.

##### Returns

`DrawBufferManager`

DrawBufferManager 인스턴스 또는 `null`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`drawBufferManager`](../../Display/classes/Mesh.md#drawbuffermanager)

***

***

### drawCommandSlot

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **drawCommandSlot**(): `DrawCommandSlot`

Defined in: [src/display/mesh/Mesh.ts:225](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L225)

드로우 커맨드 슬롯을 반환합니다.

##### Returns

`DrawCommandSlot`

DrawCommandSlot 인스턴스 또는 `null`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`drawCommandSlot`](../../Display/classes/Mesh.md#drawcommandslot)

***

***

### drawDebugger

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **drawDebugger**(): [`DrawDebuggerMesh`](../../Display/namespaces/DrawDebugger/classes/DrawDebuggerMesh.md)

Defined in: [src/display/mesh/Mesh.ts:278](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L278)

디버그 메시 객체를 반환합니다.

##### Returns

[`DrawDebuggerMesh`](../../Display/namespaces/DrawDebugger/classes/DrawDebuggerMesh.md)

DrawDebuggerMesh 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`drawDebugger`](../../Display/classes/Mesh.md#drawdebugger)

***

***

### enableDebugger

#### Get Signature

> **get** **enableDebugger**(): `boolean`

Defined in: [src/display/mesh/Mesh.ts:261](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L261)

디버거 활성화 여부를 가져오거나 설정합니다.

##### Returns

`boolean`

디버거 활성화 여부

#### Set Signature

> **set** **enableDebugger**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:265](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L265)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`enableDebugger`](../../Display/classes/Mesh.md#enabledebugger)

***

***

### enableWaterInteraction

#### Get Signature

> **get** **enableWaterInteraction**(): `boolean`

Defined in: [src/display/mesh/Mesh.ts:450](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L450)

물(Lake)과의 실시간 파동 인터랙션 활성화 여부를 가져오거나 설정합니다.

##### Returns

`boolean`

물 파동 인터랙션 활성화 여부

#### Set Signature

> **set** **enableWaterInteraction**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:454](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L454)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`enableWaterInteraction`](../../Display/classes/Mesh.md#enablewaterinteraction)

***

***

### events

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **events**(): `any`

Defined in: [src/display/mesh/Mesh.ts:410](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L410)

등록된 이벤트 맵 객체를 반환합니다.

##### Returns

`any`

등록된 이벤트 객체

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`events`](../../Display/classes/Mesh.md#events)

***

***

### globalVertexSlotIndex

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **globalVertexSlotIndex**(): `number`

Defined in: [src/display/mesh/Mesh.ts:213](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L213)

글로벌 버퍼 슬롯 인덱스를 반환합니다.

##### Returns

`number`

글로벌 버텍스 슬롯 인덱스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`globalVertexSlotIndex`](../../Display/classes/Mesh.md#globalvertexslotindex)

***

***

### gpuDevice

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **gpuDevice**(): `GPUDevice`

Defined in: [src/display/mesh/core/MeshBase.ts:161](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L161)

현재 인스턴스에 연결된 WebGPU 디바이스를 반환합니다.

##### Returns

`GPUDevice`

GPUDevice 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`gpuDevice`](../../Display/classes/Mesh.md#gpudevice)

***

***

### ignoreFrustumCulling

#### Get Signature

> **get** **ignoreFrustumCulling**(): `boolean`

Defined in: [src/display/mesh/Mesh.ts:350](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L350)

프러스텀 컬링 무시 여부를 가져오거나 설정합니다.

##### Returns

`boolean`

프러스텀 컬링 무시 여부

#### Set Signature

> **set** **ignoreFrustumCulling**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:354](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L354)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`ignoreFrustumCulling`](../../Display/classes/Mesh.md#ignorefrustumculling)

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

[`Mesh`](../../Display/classes/Mesh.md).[`instanceId`](../../Display/classes/Mesh.md#instanceid)

***

***

### LODManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **LODManager**(): [`LODManager`](../../Display/namespaces/CoreMesh/classes/LODManager.md)

Defined in: [src/display/mesh/Mesh.ts:249](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L249)

LOD(Level of Detail) 매니저를 반환합니다.

##### Returns

[`LODManager`](../../Display/namespaces/CoreMesh/classes/LODManager.md)

LODManager 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`LODManager`](../../Display/classes/Mesh.md#lodmanager)

***

***

### minScreenSpaceSize

#### Get Signature

> **get** **minScreenSpaceSize**(): `number`

Defined in: [src/display/mesh/Mesh.ts:382](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L382)

투영 면적 컬링의 화면상 크기 비율 임계값을 가져오거나 설정합니다.

##### Returns

`number`

화면상 크기 비율 임계값

#### Set Signature

> **set** **minScreenSpaceSize**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:386](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L386)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`minScreenSpaceSize`](../../Display/classes/Mesh.md#minscreenspacesize)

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

[`Mesh`](../../Display/classes/Mesh.md).[`name`](../../Display/classes/Mesh.md#name)

***

***

### numChildren

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **numChildren**(): `number`

Defined in: [src/display/mesh/core/Object3DContainer.ts:86](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L86)

등록된 자식 객체의 개수를 반환합니다.

##### Returns

`number`

자식 객체 개수

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`numChildren`](../../Display/classes/Mesh.md#numchildren)

***

***

### opacity

#### Get Signature

> **get** **opacity**(): `number`

Defined in: [src/display/mesh/Mesh.ts:332](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L332)

메시의 투명도를 가져오거나 설정합니다 (0~1).

##### Returns

`number`

투명도 값 (0~1)

#### Set Signature

> **set** **opacity**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:336](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L336)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`opacity`](../../Display/classes/Mesh.md#opacity)

***

***

### parent

#### Get Signature

> **get** **parent**(): [`Object3DContainer`](../../Display/namespaces/CoreMesh/classes/Object3DContainer.md)

Defined in: [src/display/mesh/Mesh.ts:434](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L434)

설정된 부모 컨테이너 객체를 가져오거나 설정합니다.

##### Returns

[`Object3DContainer`](../../Display/namespaces/CoreMesh/classes/Object3DContainer.md)

부모 Object3DContainer 인스턴스

#### Set Signature

> **set** **parent**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:438](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L438)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`Object3DContainer`](../../Display/namespaces/CoreMesh/classes/Object3DContainer.md) |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`parent`](../../Display/classes/Mesh.md#parent)

***

***

### pickingId

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **pickingId**(): `number`

Defined in: [src/display/mesh/Mesh.ts:398](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L398)

피킹 ID를 반환합니다.

##### Returns

`number`

피킹 식별자 값

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`pickingId`](../../Display/classes/Mesh.md#pickingid)

***

***

### pivotX

#### Get Signature

> **get** **pivotX**(): `number`

Defined in: [src/display/mesh/Mesh.ts:499](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L499)

피벗 X 좌표를 가져오거나 설정합니다.

##### Returns

`number`

피벗 X 좌표

#### Set Signature

> **set** **pivotX**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:503](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L503)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`pivotX`](../../Display/classes/Mesh.md#pivotx)

***

***

### pivotY

#### Get Signature

> **get** **pivotY**(): `number`

Defined in: [src/display/mesh/Mesh.ts:516](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L516)

피벗 Y 좌표를 가져오거나 설정합니다.

##### Returns

`number`

피벗 Y 좌표

#### Set Signature

> **set** **pivotY**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:520](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L520)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`pivotY`](../../Display/classes/Mesh.md#pivoty)

***

***

### pivotZ

#### Get Signature

> **get** **pivotZ**(): `number`

Defined in: [src/display/mesh/Mesh.ts:533](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L533)

피벗 Z 좌표를 가져오거나 설정합니다.

##### Returns

`number`

피벗 Z 좌표

#### Set Signature

> **set** **pivotZ**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:537](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L537)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`pivotZ`](../../Display/classes/Mesh.md#pivotz)

***

***

### position

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **position**(): `Float32Array`

Defined in: [src/display/mesh/Mesh.ts:601](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L601)

현재 위치를 반환합니다. [x, y, z]

##### Returns

`Float32Array`

위치 배열

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`position`](../../Display/classes/Mesh.md#position)

***

***

### primitiveState

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **primitiveState**(): [`PrimitiveState`](../../RenderState/classes/PrimitiveState.md)

Defined in: [src/display/mesh/core/MeshBase.ts:137](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L137)

객체의 프리미티브 렌더링 상태(`PrimitiveState`)를 반환합니다.

##### Returns

[`PrimitiveState`](../../RenderState/classes/PrimitiveState.md)

PrimitiveState 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`primitiveState`](../../Display/classes/Mesh.md#primitivestate)

***

***

### redGPUContext

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **redGPUContext**(): [`RedGPUContext`](../../Context/classes/RedGPUContext.md)

Defined in: [src/display/mesh/core/MeshBase.ts:173](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L173)

현재 인스턴스에 연결된 RedGPUContext를 반환합니다.

##### Returns

[`RedGPUContext`](../../Context/classes/RedGPUContext.md)

RedGPUContext 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`redGPUContext`](../../Display/classes/Mesh.md#redgpucontext)

***

***

### rotation

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **rotation**(): `Float32Array`

Defined in: [src/display/mesh/Mesh.ts:727](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L727)

현재 회전값을 반환합니다. [x, y, z] (도)

##### Returns

`Float32Array`

회전값 배열 (도)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`rotation`](../../Display/classes/Mesh.md#rotation)

***

***

### rotationX

#### Get Signature

> **get** **rotationX**(): `number`

Defined in: [src/display/mesh/Mesh.ts:676](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L676)

X축 회전값을 가져오거나 설정합니다 (도).

##### Returns

`number`

X축 회전값 (도)

#### Set Signature

> **set** **rotationX**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:680](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L680)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`rotationX`](../../Display/classes/Mesh.md#rotationx)

***

***

### rotationY

#### Get Signature

> **get** **rotationY**(): `number`

Defined in: [src/display/mesh/Mesh.ts:693](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L693)

Y축 회전값을 가져오거나 설정합니다 (도).

##### Returns

`number`

Y축 회전값 (도)

#### Set Signature

> **set** **rotationY**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:697](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L697)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`rotationY`](../../Display/classes/Mesh.md#rotationy)

***

***

### rotationZ

#### Get Signature

> **get** **rotationZ**(): `number`

Defined in: [src/display/mesh/Mesh.ts:710](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L710)

Z축 회전값을 가져오거나 설정합니다 (도).

##### Returns

`number`

Z축 회전값 (도)

#### Set Signature

> **set** **rotationZ**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:714](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L714)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`rotationZ`](../../Display/classes/Mesh.md#rotationz)

***

***

### scale

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **scale**(): `Float32Array`

Defined in: [src/display/mesh/Mesh.ts:664](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L664)

현재 스케일을 반환합니다. [x, y, z]

##### Returns

`Float32Array`

스케일 배열

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`scale`](../../Display/classes/Mesh.md#scale)

***

***

### scaleX

#### Get Signature

> **get** **scaleX**(): `number`

Defined in: [src/display/mesh/Mesh.ts:613](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L613)

X축 스케일을 가져오거나 설정합니다.

##### Returns

`number`

X축 스케일 값

#### Set Signature

> **set** **scaleX**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:617](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L617)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`scaleX`](../../Display/classes/Mesh.md#scalex)

***

***

### scaleY

#### Get Signature

> **get** **scaleY**(): `number`

Defined in: [src/display/mesh/Mesh.ts:630](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L630)

Y축 스케일을 가져오거나 설정합니다.

##### Returns

`number`

Y축 스케일 값

#### Set Signature

> **set** **scaleY**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:634](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L634)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`scaleY`](../../Display/classes/Mesh.md#scaley)

***

***

### scaleZ

#### Get Signature

> **get** **scaleZ**(): `number`

Defined in: [src/display/mesh/Mesh.ts:647](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L647)

Z축 스케일을 가져오거나 설정합니다.

##### Returns

`number`

Z축 스케일 값

#### Set Signature

> **set** **scaleZ**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:651](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L651)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`scaleZ`](../../Display/classes/Mesh.md#scalez)

***

***

### useScreenSpaceSizeCulling

#### Get Signature

> **get** **useScreenSpaceSizeCulling**(): `boolean`

Defined in: [src/display/mesh/Mesh.ts:366](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L366)

투영 면적 컬링(Screen Space Size Culling) 사용 여부를 가져오거나 설정합니다.

##### Returns

`boolean`

투영 면적 컬링 사용 여부

#### Set Signature

> **set** **useScreenSpaceSizeCulling**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:370](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L370)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`useScreenSpaceSizeCulling`](../../Display/classes/Mesh.md#usescreenspacesizeculling)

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

[`Mesh`](../../Display/classes/Mesh.md).[`uuid`](../../Display/classes/Mesh.md#uuid)

***

***

### vertexStateBuffers

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **vertexStateBuffers**(): `GPUVertexBufferLayout`[]

Defined in: [src/display/mesh/Mesh.ts:422](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L422)

버텍스 상태 버퍼 레이아웃 배열을 반환합니다.

##### Returns

`GPUVertexBufferLayout`[]

GPUVertexBufferLayout 배열

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`vertexStateBuffers`](../../Display/classes/Mesh.md#vertexstatebuffers)

***

***

### visible

#### Get Signature

> **get** **visible**(): `boolean`

Defined in: [src/display/mesh/core/Object3DContainer.ts:47](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L47)

객체 및 하위 자식 계층의 렌더링 가시성 여부를 반환합니다.

##### Returns

`boolean`

가시성 여부 (기본값: `true`)

#### Set Signature

> **set** **visible**(`value`): `void`

Defined in: [src/display/mesh/core/Object3DContainer.ts:59](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L59)

객체 및 하위 자식 계층의 렌더링 가시성 여부를 설정합니다. `false`로 설정하면 자신과 모든 자식의 렌더링·섀도우·피킹이 스킵됩니다.

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `value` | `boolean` | 설정할 가시성 불리언 값 |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`visible`](../../Display/classes/Mesh.md#visible)

***

***

### waterWaveStrength

#### Get Signature

> **get** **waterWaveStrength**(): `number`

Defined in: [src/display/mesh/Mesh.ts:475](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L475)

물 파동 생성 강도 배율을 가져오거나 설정합니다 (기본값: 1.0).

##### Returns

`number`

물 파동 생성 강도 배율

#### Set Signature

> **set** **waterWaveStrength**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:479](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L479)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`waterWaveStrength`](../../Display/classes/Mesh.md#waterwavestrength)

***

***

### x

#### Get Signature

> **get** **x**(): `number`

Defined in: [src/display/mesh/Mesh.ts:550](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L550)

X 위치 좌표를 가져오거나 설정합니다.

##### Returns

`number`

X 위치 좌표

#### Set Signature

> **set** **x**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:554](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L554)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`x`](../../Display/classes/Mesh.md#x)

***

***

### y

#### Get Signature

> **get** **y**(): `number`

Defined in: [src/display/mesh/Mesh.ts:567](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L567)

Y 위치 좌표를 가져오거나 설정합니다.

##### Returns

`number`

Y 위치 좌표

#### Set Signature

> **set** **y**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:571](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L571)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`y`](../../Display/classes/Mesh.md#y)

***

***

### z

#### Get Signature

> **get** **z**(): `number`

Defined in: [src/display/mesh/Mesh.ts:584](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L584)

Z 위치 좌표를 가져오거나 설정합니다.

##### Returns

`number`

Z 위치 좌표

#### Set Signature

> **set** **z**(`value`): `void`

Defined in: [src/display/mesh/Mesh.ts:588](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L588)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`z`](../../Display/classes/Mesh.md#z)

</details>


***

## 상속받은 메서드

<details>
<summary>상속받은 메서드 보기 (클릭하여 확장)</summary>

### addChild()

> **addChild**(`child`): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/core/Object3DContainer.ts:117](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L117)

자식 객체를 컨테이너 끝에 추가합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | 추가할 자식 객체 |

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

추가된 자식 객체 (실패 시 `null`)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`addChild`](../../Display/classes/Mesh.md#addchild)

***

***

### addChildAt()

> **addChildAt**(`child`, `index`): `Lake`

Defined in: [src/display/mesh/core/Object3DContainer.ts:143](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L143)

지정한 인덱스 위치에 자식 객체를 추가합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | 추가할 자식 객체 |
| `index` | `number` | 삽입할 인덱스 위치 |

#### Returns

`Lake`

현재 컨테이너 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`addChildAt`](../../Display/classes/Mesh.md#addchildat)

***

***

### addListener()

> **addListener**(`eventName`, `callback`): `void`

Defined in: [src/display/mesh/Mesh.ts:891](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L891)

이벤트 리스너를 추가합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `eventName` | `string` | 이벤트 이름 |
| `callback` | `Function` | 콜백 함수 |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`addListener`](../../Display/classes/Mesh.md#addlistener)

***

***

### clone()

> **clone**(): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/Mesh.ts:1012](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L1012)

**`Experimental`**

메시를 복제합니다.

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

복제된 Mesh 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`clone`](../../Display/classes/Mesh.md#clone)

***

***

### contains()

> **contains**(`child`): `boolean`

Defined in: [src/display/mesh/core/Object3DContainer.ts:101](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L101)

지정한 객체가 현재 컨테이너의 자식인지 확인합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | 확인할 자식 객체 |

#### Returns

`boolean`

포함 여부

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`contains`](../../Display/classes/Mesh.md#contains)

***

***

### createMeshVertexShaderModuleBASIC()

> **createMeshVertexShaderModuleBASIC**(`VERTEX_SHADER_MODULE_NAME`, `SHADER_INFO`, `UNIFORM_STRUCT_BASIC`, `vertexModuleSource`): `GPUShaderModule`

Defined in: [src/display/mesh/Mesh.ts:1758](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L1758)

기본 메시 버텍스 셰이더 모듈과 유니폼 바인드 그룹을 생성하고 반환합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `VERTEX_SHADER_MODULE_NAME` | `any` | 버텍스 셰이더 모듈 이름 |
| `SHADER_INFO` | `any` | 파싱된 WGSL 셰이더 정보 |
| `UNIFORM_STRUCT_BASIC` | `any` | 버텍스 유니폼 구조체 정보 |
| `vertexModuleSource` | `any` | 버텍스 셰이더 WGSL 소스 코드 |

#### Returns

`GPUShaderModule`

생성된 GPUShaderModule 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`createMeshVertexShaderModuleBASIC`](../../Display/classes/Mesh.md#createmeshvertexshadermodulebasic)

***

***

### getChildAt()

> **getChildAt**(`index`): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/core/Object3DContainer.ts:171](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L171)

지정한 인덱스에 위치한 자식 객체를 반환합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `index` | `number` | 조회할 인덱스 위치 |

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

해당 위치의 자식 객체 (범위 초과 시 `undefined`)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`getChildAt`](../../Display/classes/Mesh.md#getchildat)

***

***

### getChildIndex()

> **getChildIndex**(`child`): `number`

Defined in: [src/display/mesh/core/Object3DContainer.ts:191](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L191)

지정한 자식 객체의 인덱스를 반환합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | 인덱스를 조회할 자식 객체 |

#### Returns

`number`

자식 객체의 인덱스 (존재하지 않으면 `-1`)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`getChildIndex`](../../Display/classes/Mesh.md#getchildindex)

***

***

### getCombinedOpacity()

> **getCombinedOpacity**(): `number`

Defined in: [src/display/mesh/Mesh.ts:872](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L872)

부모 계층을 고려한 통합 투명도를 계산하여 반환합니다.

#### Returns

`number`

통합 투명도 값

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`getCombinedOpacity`](../../Display/classes/Mesh.md#getcombinedopacity)

***

***

### getScreenPoint()

> **getScreenPoint**(`view`): \[`number`, `number`\]

Defined in: [src/display/mesh/core/MeshBase.ts:245](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L245)

지정된 뷰를 기준으로 이 객체의 2D 화면 좌표를 반환합니다.

#### Example
```typescript
const screenPos = mesh.getScreenPoint(view3D);
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `view` | [`View3D`](../../Display/classes/View3D.md) | 기준이 되는 View3D 인스턴스 |

#### Returns

\[`number`, `number`\]

화면 좌표 `[x, y]`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`getScreenPoint`](../../Display/classes/Mesh.md#getscreenpoint)

***

***

### initGPURenderInfos()

> **initGPURenderInfos**(): `void`

Defined in: [src/display/mesh/Mesh.ts:1724](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L1724)

메시의 GPU 렌더링 정보(VertexGPURenderInfo)를 초기화하고 파이프라인을 갱신합니다.

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`initGPURenderInfos`](../../Display/classes/Mesh.md#initgpurenderinfos)

***

***

### localToWorld()

> **localToWorld**(`x`, `y`, `z`): \[`number`, `number`, `number`\]

Defined in: [src/display/mesh/core/MeshBase.ts:225](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L225)

이 객체의 로컬 공간 좌표를 월드 공간 좌표로 변환합니다.

#### Example
```typescript
const worldPos = mesh.localToWorld(0, 1, 0);
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x` | `number` | 로컬 X 좌표 |
| `y` | `number` | 로컬 Y 좌표 |
| `z` | `number` | 로컬 Z 좌표 |

#### Returns

\[`number`, `number`, `number`\]

변환된 월드 좌표 `[x, y, z]`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`localToWorld`](../../Display/classes/Mesh.md#localtoworld)

***

***

### lookAt()

> **lookAt**(`targetX`, `targetY?`, `targetZ?`): `void`

Defined in: [src/display/mesh/Mesh.ts:910](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L910)

메시가 특정 좌표를 바라보도록 회전시킵니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `targetX` | `number` \| \[`number`, `number`, `number`\] | 대상 X 좌표 또는 [x, y, z] 배열 |
| `targetY?` | `number` | 대상 Y 좌표 (targetX가 배열인 경우 무시됨) |
| `targetZ?` | `number` | 대상 Z 좌표 (targetX가 배열인 경우 무시됨) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`lookAt`](../../Display/classes/Mesh.md#lookat)

***

***

### removeAllChildren()

> **removeAllChildren**(): `Lake`

Defined in: [src/display/mesh/core/Object3DContainer.ts:337](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L337)

컨테이너의 모든 자식 객체를 제거합니다.

#### Returns

`Lake`

현재 컨테이너 인스턴스

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`removeAllChildren`](../../Display/classes/Mesh.md#removeallchildren)

***

***

### removeChild()

> **removeChild**(`child`): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/core/Object3DContainer.ts:293](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L293)

지정한 자식 객체를 컨테이너에서 제거합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | 제거할 자식 객체 |

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

제거된 자식 객체

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`removeChild`](../../Display/classes/Mesh.md#removechild)

***

***

### removeChildAt()

> **removeChildAt**(`index`): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/core/Object3DContainer.ts:318](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L318)

지정한 인덱스의 자식 객체를 컨테이너에서 제거합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `index` | `number` | 제거할 자식 객체의 인덱스 |

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

제거된 자식 객체

#### Throws

해당 인덱스에 자식 객체가 존재하지 않을 경우 Error 발생

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`removeChildAt`](../../Display/classes/Mesh.md#removechildat)

***

***

### setCastShadowRecursively()

> **setCastShadowRecursively**(`value?`): `void`

Defined in: [src/display/mesh/Mesh.ts:805](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L805)

하위 계층의 모든 객체에 그림자 캐스팅 여부를 설정합니다.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `value?` | `boolean` | `false` | 캐스팅 여부 (기본값: false) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setCastShadowRecursively`](../../Display/classes/Mesh.md#setcastshadowrecursively)

***

***

### setChildIndex()

> **setChildIndex**(`child`, `index`): `void`

Defined in: [src/display/mesh/core/Object3DContainer.ts:212](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L212)

자식 객체의 인덱스 위치를 변경합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | 위치를 변경할 자식 객체 |
| `index` | `number` | 새로 지정할 인덱스 |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setChildIndex`](../../Display/classes/Mesh.md#setchildindex)

***

***

### setEnableDebuggerRecursively()

> **setEnableDebuggerRecursively**(`enableDebugger?`): `void`

Defined in: [src/display/mesh/Mesh.ts:786](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L786)

하위 계층의 모든 객체에 디버거 활성화 여부를 설정합니다.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `enableDebugger?` | `boolean` | `false` | 활성화 여부 (기본값: false) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setEnableDebuggerRecursively`](../../Display/classes/Mesh.md#setenabledebuggerrecursively)

***

***

### setIgnoreFrustumCullingRecursively()

> **setIgnoreFrustumCullingRecursively**(`value?`): `void`

Defined in: [src/display/mesh/Mesh.ts:843](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L843)

하위 계층의 모든 객체에 프러스텀 컬링 무시 여부를 설정합니다.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `value?` | `boolean` | `false` | 무시 여부 (기본값: false) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setIgnoreFrustumCullingRecursively`](../../Display/classes/Mesh.md#setignorefrustumcullingrecursively)

***

***

### setPosition()

> **setPosition**(`x`, `y?`, `z?`): `void`

Defined in: [src/display/mesh/Mesh.ts:969](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L969)

위치를 설정합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x` | `number` | X 좌표 |
| `y?` | `number` | Y 좌표 (생략 시 x와 동일) |
| `z?` | `number` | Z 좌표 (생략 시 x와 동일) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setPosition`](../../Display/classes/Mesh.md#setposition)

***

***

### setReceiveShadowRecursively()

> **setReceiveShadowRecursively**(`value?`): `void`

Defined in: [src/display/mesh/Mesh.ts:824](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L824)

하위 계층의 모든 객체에 그림자 수신 여부를 설정합니다.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `value?` | `boolean` | `false` | 수신 여부 (기본값: false) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setReceiveShadowRecursively`](../../Display/classes/Mesh.md#setreceiveshadowrecursively)

***

***

### setRotation()

> **setRotation**(`rotationX`, `rotationY?`, `rotationZ?`): `void`

Defined in: [src/display/mesh/Mesh.ts:993](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L993)

회전값을 설정합니다. (도)

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `rotationX` | `number` | X축 회전 |
| `rotationY?` | `number` | Y축 회전 (생략 시 rotationX와 동일) |
| `rotationZ?` | `number` | Z축 회전 (생략 시 rotationX와 동일) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setRotation`](../../Display/classes/Mesh.md#setrotation)

***

***

### setScale()

> **setScale**(`x`, `y?`, `z?`): `void`

Defined in: [src/display/mesh/Mesh.ts:945](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L945)

스케일을 설정합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x` | `number` | X축 스케일 |
| `y?` | `number` | Y축 스케일 (생략 시 x와 동일) |
| `z?` | `number` | Z축 스케일 (생략 시 x와 동일) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setScale`](../../Display/classes/Mesh.md#setscale)

***

***

### swapChildren()

> **swapChildren**(`child1`, `child2`): `void`

Defined in: [src/display/mesh/core/Object3DContainer.ts:241](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L241)

두 자식 객체의 배열 내 순서(인덱스)를 서로 맞바꿉니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child1` | [`Mesh`](../../Display/classes/Mesh.md) | 첫 번째 자식 객체 |
| `child2` | [`Mesh`](../../Display/classes/Mesh.md) | 두 번째 자식 객체 |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`swapChildren`](../../Display/classes/Mesh.md#swapchildren)

***

***

### swapChildrenAt()

> **swapChildrenAt**(`index1`, `index2`): `void`

Defined in: [src/display/mesh/core/Object3DContainer.ts:267](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L267)

지정된 두 인덱스에 있는 자식 객체들의 위치를 서로 맞바꿉니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `index1` | `number` | 첫 번째 인덱스 |
| `index2` | `number` | 두 번째 인덱스 |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`swapChildrenAt`](../../Display/classes/Mesh.md#swapchildrenat)

***

***

### worldToLocal()

> **worldToLocal**(`x`, `y`, `z`): \[`number`, `number`, `number`\]

Defined in: [src/display/mesh/core/MeshBase.ts:199](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L199)

월드 공간 좌표를 이 객체의 로컬 공간 좌표로 변환합니다.

#### Example
```typescript
const localPos = mesh.worldToLocal(10, 5, 0);
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x` | `number` | 월드 X 좌표 |
| `y` | `number` | 월드 Y 좌표 |
| `z` | `number` | 월드 Z 좌표 |

#### Returns

\[`number`, `number`, `number`\]

변환된 로컬 좌표 `[x, y, z]`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`worldToLocal`](../../Display/classes/Mesh.md#worldtolocal)

</details>
