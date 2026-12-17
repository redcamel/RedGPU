[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Water](../README.md) / Lake

# Class: Lake

Defined in: [src/water/Lake.ts:39](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L39)

Lake water surface mesh class representing real-time waves and object interaction ripples.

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

Creates a `Lake` instance.

#### Example
```typescript
const lake = new RedGPU.Water.Lake(redGPUContext, 100, 100, 64, 64);
```

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../Context/classes/RedGPUContext.md) | `undefined` | `RedGPUContext` instance |
| `width?` | `number` | `100` | Width of the lake (default: `100`) |
| `height?` | `number` | `100` | Height of the lake (default: `100`) |
| `widthSegments?` | `number` | `64` | Number of width segments (default: `64`) |
| `heightSegments?` | `number` | `64` | Number of height segments (default: `64`) |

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

Returns the `Ground` geometry instance of the lake surface.

##### Returns

[`Ground`](../../Primitive/classes/Ground.md)

`Ground` geometry instance

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`geometry`](../../Display/classes/Mesh.md#geometry)

***

***

### interactionEnabled

#### Get Signature

> **get** **interactionEnabled**(): `boolean`

Defined in: [src/water/Lake.ts:210](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L210)

Whether water surface interaction simulation is enabled. (Default: `true`)

##### Returns

`boolean`

Whether interaction is enabled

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

Target mesh tracked as the center of the interaction simulation. If `null`, operates around the lake center.

##### Returns

[`Mesh`](../../Display/classes/Mesh.md)

Tracked target `Mesh` or `null`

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

Returns whether this object is a water surface.

##### Returns

`boolean`

Whether this is a water surface (`true`)

***

***

### material

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **material**(): [`LakeMaterial`](../namespaces/LakeCore/classes/LakeMaterial.md)

Defined in: [src/water/Lake.ts:222](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L222)

Returns the `LakeMaterial` instance applied to the lake surface.

##### Returns

[`LakeMaterial`](../namespaces/LakeCore/classes/LakeMaterial.md)

`LakeMaterial` instance

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`material`](../../Display/classes/Mesh.md#material)

***

***

### rippleDamping

#### Get Signature

> **get** **rippleDamping**(): `number`

Defined in: [src/water/Lake.ts:262](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L262)

Damping factor of interaction ripples. (Default: `0.012`)

##### Returns

`number`

Ripple damping factor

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

Normal strength of interaction ripples. (Default: `1.0`)

##### Returns

`number`

Ripple normal strength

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

Propagation speed of interaction ripples. (Default: `0.32`)

##### Returns

`number`

Ripple propagation speed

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

World Y coordinate (`this.y`) of the lake surface.

##### Returns

`number`

Water surface Y coordinate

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

Vertex wave amplitude. (Min: `0`, default: `0.025`)

##### Returns

`number`

Vertex wave amplitude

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

Vertex wave wavelength. (Min: `0.1`, default: `16.0`)

##### Returns

`number`

Vertex wave wavelength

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

Creates the lake vertex shader module.

#### Returns

`GPUShaderModule`

Created `GPUShaderModule`

#### Overrides

`Mesh.createCustomMeshVertexShaderModule`

***

***

### destroy()

> **destroy**(): `void`

Defined in: [src/water/Lake.ts:347](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L347)

Destroys the `Lake` instance and releases internal GPU resources.

#### Returns

`void`

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`destroy`](../../Display/classes/Mesh.md#destroy)

***

***

### render()

> **render**(`renderViewStateData`): `void`

Defined in: [src/water/Lake.ts:313](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/water/Lake.ts#L313)

Updates water surface interaction and renders the lake mesh.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `renderViewStateData` | [`RenderViewStateData`](../../Display/namespaces/CoreView/classes/RenderViewStateData.md) | Render state data of the current view |

#### Returns

`void`

#### Overrides

[`Mesh`](../../Display/classes/Mesh.md).[`render`](../../Display/classes/Mesh.md#render)

***

***

## Inherited Properties

<details>
<summary>View inherited properties (Click to expand)</summary>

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

GLTF morph, skin, and clip animation information.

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

Whether to cast shadows

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`castShadow`](../../Display/classes/Mesh.md#castshadow)

***

***

### dirtyLOD

> **dirtyLOD**: `boolean` = `false`

Defined in: [src/display/mesh/Mesh.ts:105](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L105)

Whether LOD info needs update

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`dirtyLOD`](../../Display/classes/Mesh.md#dirtylod)

***

***

### dirtyOpacity

> **dirtyOpacity**: `boolean` = `true`

Defined in: [src/display/mesh/core/MeshBase.ts:74](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L74)

Whether the opacity needs to be updated.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`dirtyOpacity`](../../Display/classes/Mesh.md#dirtyopacity)

***

***

### dirtyPipeline

> **dirtyPipeline**: `boolean` = `true`

Defined in: [src/display/mesh/core/MeshBase.ts:64](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L64)

Whether the render pipeline needs to be updated.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`dirtyPipeline`](../../Display/classes/Mesh.md#dirtypipeline)

***

***

### dirtyTransform

> **dirtyTransform**: `boolean` = `true`

Defined in: [src/display/mesh/core/MeshBase.ts:69](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L69)

Whether the transform matrix needs to be updated.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`dirtyTransform`](../../Display/classes/Mesh.md#dirtytransform)

***

***

### gltfLoaderInfo

> **gltfLoaderInfo**: [`GLTFLoader`](../../../classes/GLTFLoader.md)

Defined in: [src/display/mesh/core/MeshBase.ts:59](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L59)

GLTFLoader instance information that loaded this object.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`gltfLoaderInfo`](../../Display/classes/Mesh.md#gltfloaderinfo)

***

***

### gpuRenderInfo

> **gpuRenderInfo**: [`VertexGPURenderInfo`](../../Display/namespaces/CoreMesh/classes/VertexGPURenderInfo.md)

Defined in: [src/display/mesh/core/MeshBase.ts:37](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L37)

GPU vertex render information object.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`gpuRenderInfo`](../../Display/classes/Mesh.md#gpurenderinfo)

***

***

### isInstanceofMesh

> **isInstanceofMesh**: `boolean`

Defined in: [src/display/mesh/Mesh.ts:57](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L57)

Identifier to determine if it is a Mesh instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`isInstanceofMesh`](../../Display/classes/Mesh.md#isinstanceofmesh)

***

***

### localMatrix

> **localMatrix**: [`mat4`](../../Math/type-aliases/mat4.md)

Defined in: [src/display/mesh/core/MeshBase.ts:84](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L84)

Local transformation matrix relative to the parent.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`localMatrix`](../../Display/classes/Mesh.md#localmatrix)

***

***

### modelMatrix

> **modelMatrix**: [`mat4`](../../Math/type-aliases/mat4.md)

Defined in: [src/display/mesh/core/MeshBase.ts:79](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L79)

Model matrix with world transformation applied.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`modelMatrix`](../../Display/classes/Mesh.md#modelmatrix)

***

***

### normalModelMatrix

> **normalModelMatrix**: [`mat4`](../../Math/type-aliases/mat4.md)

Defined in: [src/display/mesh/core/MeshBase.ts:89](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L89)

Normal model matrix used for normal vector transformation.

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`normalModelMatrix`](../../Display/classes/Mesh.md#normalmodelmatrix)

***

***

### passFrustumCulling

> **passFrustumCulling**: `boolean` = `true`

Defined in: [src/display/mesh/Mesh.ts:110](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L110)

Whether it passed frustum culling

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`passFrustumCulling`](../../Display/classes/Mesh.md#passfrustumculling)

***

***

### receiveShadow

> **receiveShadow**: `boolean`

Defined in: [src/display/mesh/Mesh.ts:46](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L46)

Whether to receive shadows

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`receiveShadow`](../../Display/classes/Mesh.md#receiveshadow)

***

***

### useDisplacementTexture

> **useDisplacementTexture**: `boolean`

Defined in: [src/display/mesh/Mesh.ts:52](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L52)

Whether to use displacement texture

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`useDisplacementTexture`](../../Display/classes/Mesh.md#usedisplacementtexture)

***

### boundingAABB

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **boundingAABB**(): [`AABB`](../../Bound/classes/AABB.md)

Defined in: [src/display/mesh/Mesh.ts:754](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L754)

Returns the AABB (Axis-Aligned Bounding Box) information. (Zero-GC in-place reuse)

##### Returns

[`AABB`](../../Bound/classes/AABB.md)

Calculated AABB instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`boundingAABB`](../../Display/classes/Mesh.md#boundingaabb)

***

***

### boundingOBB

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **boundingOBB**(): [`OBB`](../../Bound/classes/OBB.md)

Defined in: [src/display/mesh/Mesh.ts:739](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L739)

Returns the OBB (Oriented Bounding Box) information.

##### Returns

[`OBB`](../../Bound/classes/OBB.md)

Calculated OBB instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`boundingOBB`](../../Display/classes/Mesh.md#boundingobb)

***

***

### children

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **children**(): [`Mesh`](../../Display/classes/Mesh.md)[]

Defined in: [src/display/mesh/core/Object3DContainer.ts:74](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L74)

Returns the array of child objects.

##### Returns

[`Mesh`](../../Display/classes/Mesh.md)[]

Array of child Meshes (`Mesh[]`)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`children`](../../Display/classes/Mesh.md#children)

***

***

### combinedBoundingAABB

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **combinedBoundingAABB**(): [`AABB`](../../Bound/classes/AABB.md)

Defined in: [src/display/mesh/Mesh.ts:774](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L774)

Returns the combined AABB information including child objects.

##### Returns

[`AABB`](../../Bound/classes/AABB.md)

Combined AABB instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`combinedBoundingAABB`](../../Display/classes/Mesh.md#combinedboundingaabb)

***

***

### currentShaderModuleName

#### Get Signature

> **get** **currentShaderModuleName**(): `string`

Defined in: [src/display/mesh/core/MeshBase.ts:121](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L121)

Gets or sets the name of the currently applied vertex shader module.

##### Returns

`string`

Current vertex shader module name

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

Returns the depth/stencil rendering state (`DepthStencilState`) of the object.

##### Returns

[`DepthStencilState`](../../RenderState/classes/DepthStencilState.md)

DepthStencilState instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`depthStencilState`](../../Display/classes/Mesh.md#depthstencilstate)

***

***

### drawBufferManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **drawBufferManager**(): `DrawBufferManager`

Defined in: [src/display/mesh/Mesh.ts:237](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L237)

Returns the draw buffer manager.

##### Returns

`DrawBufferManager`

DrawBufferManager instance or `null`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`drawBufferManager`](../../Display/classes/Mesh.md#drawbuffermanager)

***

***

### drawCommandSlot

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **drawCommandSlot**(): `DrawCommandSlot`

Defined in: [src/display/mesh/Mesh.ts:225](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L225)

Returns the draw command slot.

##### Returns

`DrawCommandSlot`

DrawCommandSlot instance or `null`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`drawCommandSlot`](../../Display/classes/Mesh.md#drawcommandslot)

***

***

### drawDebugger

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **drawDebugger**(): [`DrawDebuggerMesh`](../../Display/namespaces/DrawDebugger/classes/DrawDebuggerMesh.md)

Defined in: [src/display/mesh/Mesh.ts:278](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L278)

Returns the debug mesh object.

##### Returns

[`DrawDebuggerMesh`](../../Display/namespaces/DrawDebugger/classes/DrawDebuggerMesh.md)

DrawDebuggerMesh instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`drawDebugger`](../../Display/classes/Mesh.md#drawdebugger)

***

***

### enableDebugger

#### Get Signature

> **get** **enableDebugger**(): `boolean`

Defined in: [src/display/mesh/Mesh.ts:261](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L261)

Gets or sets whether the debugger is enabled.

##### Returns

`boolean`

Whether the debugger is enabled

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

Gets or sets whether real-time wave interaction with water (Lake) is enabled.

##### Returns

`boolean`

Whether water wave interaction is enabled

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

Returns the registered event map object.

##### Returns

`any`

Registered events object

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`events`](../../Display/classes/Mesh.md#events)

***

***

### globalVertexSlotIndex

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **globalVertexSlotIndex**(): `number`

Defined in: [src/display/mesh/Mesh.ts:213](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L213)

Returns the global buffer slot index.

##### Returns

`number`

Global vertex slot index

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`globalVertexSlotIndex`](../../Display/classes/Mesh.md#globalvertexslotindex)

***

***

### gpuDevice

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **gpuDevice**(): `GPUDevice`

Defined in: [src/display/mesh/core/MeshBase.ts:161](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L161)

Returns the WebGPU device associated with the current instance.

##### Returns

`GPUDevice`

GPUDevice instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`gpuDevice`](../../Display/classes/Mesh.md#gpudevice)

***

***

### ignoreFrustumCulling

#### Get Signature

> **get** **ignoreFrustumCulling**(): `boolean`

Defined in: [src/display/mesh/Mesh.ts:350](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L350)

Gets or sets whether to ignore frustum culling.

##### Returns

`boolean`

Whether frustum culling is ignored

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

Returns the unique sequential instance ID assigned per class.

##### Returns

`number`

Per-class unique instance ID

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`instanceId`](../../Display/classes/Mesh.md#instanceid)

***

***

### LODManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **LODManager**(): [`LODManager`](../../Display/namespaces/CoreMesh/classes/LODManager.md)

Defined in: [src/display/mesh/Mesh.ts:249](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L249)

Returns the LOD (Level of Detail) manager.

##### Returns

[`LODManager`](../../Display/namespaces/CoreMesh/classes/LODManager.md)

LODManager instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`LODManager`](../../Display/classes/Mesh.md#lodmanager)

***

***

### minScreenSpaceSize

#### Get Signature

> **get** **minScreenSpaceSize**(): `number`

Defined in: [src/display/mesh/Mesh.ts:382](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L382)

Gets or sets the minimum size ratio threshold for screen space size culling.

##### Returns

`number`

Screen space size ratio threshold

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

Gets or sets the object name. Returns a default name (`ClassName Instance N`) if not explicitly set.

##### Returns

`string`

Object name string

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

Returns the number of registered child objects.

##### Returns

`number`

Number of child objects

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`numChildren`](../../Display/classes/Mesh.md#numchildren)

***

***

### opacity

#### Get Signature

> **get** **opacity**(): `number`

Defined in: [src/display/mesh/Mesh.ts:332](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L332)

Gets or sets the opacity of the mesh (0~1).

##### Returns

`number`

Opacity value (0~1)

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

Gets or sets the parent container object.

##### Returns

[`Object3DContainer`](../../Display/namespaces/CoreMesh/classes/Object3DContainer.md)

Parent Object3DContainer instance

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

Returns the picking ID.

##### Returns

`number`

Picking identifier value

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`pickingId`](../../Display/classes/Mesh.md#pickingid)

***

***

### pivotX

#### Get Signature

> **get** **pivotX**(): `number`

Defined in: [src/display/mesh/Mesh.ts:499](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L499)

Gets or sets the pivot X coordinate.

##### Returns

`number`

Pivot X coordinate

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

Gets or sets the pivot Y coordinate.

##### Returns

`number`

Pivot Y coordinate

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

Gets or sets the pivot Z coordinate.

##### Returns

`number`

Pivot Z coordinate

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

Returns the current position. [x, y, z]

##### Returns

`Float32Array`

Position array

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`position`](../../Display/classes/Mesh.md#position)

***

***

### primitiveState

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **primitiveState**(): [`PrimitiveState`](../../RenderState/classes/PrimitiveState.md)

Defined in: [src/display/mesh/core/MeshBase.ts:137](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L137)

Returns the primitive rendering state (`PrimitiveState`) of the object.

##### Returns

[`PrimitiveState`](../../RenderState/classes/PrimitiveState.md)

PrimitiveState instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`primitiveState`](../../Display/classes/Mesh.md#primitivestate)

***

***

### redGPUContext

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **redGPUContext**(): [`RedGPUContext`](../../Context/classes/RedGPUContext.md)

Defined in: [src/display/mesh/core/MeshBase.ts:173](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L173)

Returns the RedGPUContext associated with the current instance.

##### Returns

[`RedGPUContext`](../../Context/classes/RedGPUContext.md)

RedGPUContext instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`redGPUContext`](../../Display/classes/Mesh.md#redgpucontext)

***

***

### rotation

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **rotation**(): `Float32Array`

Defined in: [src/display/mesh/Mesh.ts:727](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L727)

Returns the current rotation values. [x, y, z] (degrees)

##### Returns

`Float32Array`

Rotation values array (degrees)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`rotation`](../../Display/classes/Mesh.md#rotation)

***

***

### rotationX

#### Get Signature

> **get** **rotationX**(): `number`

Defined in: [src/display/mesh/Mesh.ts:676](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L676)

Gets or sets the X-axis rotation value (degrees).

##### Returns

`number`

X-axis rotation value (degrees)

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

Gets or sets the Y-axis rotation value (degrees).

##### Returns

`number`

Y-axis rotation value (degrees)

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

Gets or sets the Z-axis rotation value (degrees).

##### Returns

`number`

Z-axis rotation value (degrees)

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

Returns the current scale. [x, y, z]

##### Returns

`Float32Array`

Scale array

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`scale`](../../Display/classes/Mesh.md#scale)

***

***

### scaleX

#### Get Signature

> **get** **scaleX**(): `number`

Defined in: [src/display/mesh/Mesh.ts:613](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L613)

Gets or sets the X-axis scale.

##### Returns

`number`

X-axis scale value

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

Gets or sets the Y-axis scale.

##### Returns

`number`

Y-axis scale value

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

Gets or sets the Z-axis scale.

##### Returns

`number`

Z-axis scale value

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

Gets or sets whether to use screen space size culling.

##### Returns

`boolean`

Whether screen space size culling is used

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

Returns the universally unique identifier (UUID) of the object.

##### Returns

`string`

UUID string of the object

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`uuid`](../../Display/classes/Mesh.md#uuid)

***

***

### vertexStateBuffers

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **vertexStateBuffers**(): `GPUVertexBufferLayout`[]

Defined in: [src/display/mesh/Mesh.ts:422](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L422)

Returns the array of vertex state buffer layouts.

##### Returns

`GPUVertexBufferLayout`[]

Array of GPUVertexBufferLayout

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`vertexStateBuffers`](../../Display/classes/Mesh.md#vertexstatebuffers)

***

***

### visible

#### Get Signature

> **get** **visible**(): `boolean`

Defined in: [src/display/mesh/core/Object3DContainer.ts:47](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L47)

Returns whether this object and its descendant hierarchy are visible during rendering.

##### Returns

`boolean`

Visibility flag (default: `true`)

#### Set Signature

> **set** **visible**(`value`): `void`

Defined in: [src/display/mesh/core/Object3DContainer.ts:59](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L59)

Sets whether this object and its descendant hierarchy are visible during rendering. Setting to `false` skips rendering, shadow casting, and picking for this object and all descendants.

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `value` | `boolean` | Boolean visibility value to set |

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

Gets or sets the wave generation strength multiplier (default: 1.0).

##### Returns

`number`

Water wave generation strength multiplier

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

Gets or sets the X position coordinate.

##### Returns

`number`

X position coordinate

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

Gets or sets the Y position coordinate.

##### Returns

`number`

Y position coordinate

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

Gets or sets the Z position coordinate.

##### Returns

`number`

Z position coordinate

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

## Inherited Methods

<details>
<summary>View inherited methods (Click to expand)</summary>

### addChild()

> **addChild**(`child`): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/core/Object3DContainer.ts:117](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L117)

Appends a child object to the end of the container.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | Child object to add |

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

Added child object (`null` on failure)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`addChild`](../../Display/classes/Mesh.md#addchild)

***

***

### addChildAt()

> **addChildAt**(`child`, `index`): `Lake`

Defined in: [src/display/mesh/core/Object3DContainer.ts:143](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L143)

Inserts a child object at the specified index position.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | Child object to add |
| `index` | `number` | Index position to insert at |

#### Returns

`Lake`

Current container instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`addChildAt`](../../Display/classes/Mesh.md#addchildat)

***

***

### addListener()

> **addListener**(`eventName`, `callback`): `void`

Defined in: [src/display/mesh/Mesh.ts:891](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L891)

Adds an event listener.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `eventName` | `string` | Event name |
| `callback` | `Function` | Callback function |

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

Clones the mesh.

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

Cloned Mesh instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`clone`](../../Display/classes/Mesh.md#clone)

***

***

### contains()

> **contains**(`child`): `boolean`

Defined in: [src/display/mesh/core/Object3DContainer.ts:101](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L101)

Checks whether the specified object is a child of this container.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | Child object to check |

#### Returns

`boolean`

Whether the child is contained

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`contains`](../../Display/classes/Mesh.md#contains)

***

***

### createMeshVertexShaderModuleBASIC()

> **createMeshVertexShaderModuleBASIC**(`VERTEX_SHADER_MODULE_NAME`, `SHADER_INFO`, `UNIFORM_STRUCT_BASIC`, `vertexModuleSource`): `GPUShaderModule`

Defined in: [src/display/mesh/Mesh.ts:1758](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L1758)

Creates and returns the basic mesh vertex shader module and uniform bind group.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `VERTEX_SHADER_MODULE_NAME` | `any` | Vertex shader module name |
| `SHADER_INFO` | `any` | Parsed WGSL shader info |
| `UNIFORM_STRUCT_BASIC` | `any` | Vertex uniform struct info |
| `vertexModuleSource` | `any` | Vertex shader WGSL source code |

#### Returns

`GPUShaderModule`

Created GPUShaderModule instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`createMeshVertexShaderModuleBASIC`](../../Display/classes/Mesh.md#createmeshvertexshadermodulebasic)

***

***

### getChildAt()

> **getChildAt**(`index`): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/core/Object3DContainer.ts:171](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L171)

Returns the child object at the specified index.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `index` | `number` | Index position to retrieve |

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

Child object at the index (`undefined` if out of bounds)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`getChildAt`](../../Display/classes/Mesh.md#getchildat)

***

***

### getChildIndex()

> **getChildIndex**(`child`): `number`

Defined in: [src/display/mesh/core/Object3DContainer.ts:191](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L191)

Returns the index of the specified child object.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | Child object to find the index of |

#### Returns

`number`

Index of the child object (`-1` if not found)

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`getChildIndex`](../../Display/classes/Mesh.md#getchildindex)

***

***

### getCombinedOpacity()

> **getCombinedOpacity**(): `number`

Defined in: [src/display/mesh/Mesh.ts:872](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L872)

Calculates and returns the combined opacity considering the parent hierarchy.

#### Returns

`number`

Combined opacity value

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`getCombinedOpacity`](../../Display/classes/Mesh.md#getcombinedopacity)

***

***

### getScreenPoint()

> **getScreenPoint**(`view`): \[`number`, `number`\]

Defined in: [src/display/mesh/core/MeshBase.ts:245](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L245)

Returns the 2D screen coordinates of this object based on the specified view.

#### Example
```typescript
const screenPos = mesh.getScreenPoint(view3D);
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `view` | [`View3D`](../../Display/classes/View3D.md) | Reference View3D instance |

#### Returns

\[`number`, `number`\]

Screen coordinates `[x, y]`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`getScreenPoint`](../../Display/classes/Mesh.md#getscreenpoint)

***

***

### initGPURenderInfos()

> **initGPURenderInfos**(): `void`

Defined in: [src/display/mesh/Mesh.ts:1724](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L1724)

Initializes the mesh's GPU render info (VertexGPURenderInfo) and updates the pipeline.

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`initGPURenderInfos`](../../Display/classes/Mesh.md#initgpurenderinfos)

***

***

### localToWorld()

> **localToWorld**(`x`, `y`, `z`): \[`number`, `number`, `number`\]

Defined in: [src/display/mesh/core/MeshBase.ts:225](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L225)

Converts this object's local space coordinates to world space coordinates.

#### Example
```typescript
const worldPos = mesh.localToWorld(0, 1, 0);
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x` | `number` | Local X coordinate |
| `y` | `number` | Local Y coordinate |
| `z` | `number` | Local Z coordinate |

#### Returns

\[`number`, `number`, `number`\]

Converted world coordinates `[x, y, z]`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`localToWorld`](../../Display/classes/Mesh.md#localtoworld)

***

***

### lookAt()

> **lookAt**(`targetX`, `targetY?`, `targetZ?`): `void`

Defined in: [src/display/mesh/Mesh.ts:910](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L910)

Rotates the mesh to look at a specific coordinate.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `targetX` | `number` \| \[`number`, `number`, `number`\] | Target X coordinate or [x, y, z] array |
| `targetY?` | `number` | Target Y coordinate (ignored if targetX is an array) |
| `targetZ?` | `number` | Target Z coordinate (ignored if targetX is an array) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`lookAt`](../../Display/classes/Mesh.md#lookat)

***

***

### removeAllChildren()

> **removeAllChildren**(): `Lake`

Defined in: [src/display/mesh/core/Object3DContainer.ts:337](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L337)

Removes all child objects from the container.

#### Returns

`Lake`

Current container instance

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`removeAllChildren`](../../Display/classes/Mesh.md#removeallchildren)

***

***

### removeChild()

> **removeChild**(`child`): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/core/Object3DContainer.ts:293](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L293)

Removes the specified child object from the container.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | Child object to remove |

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

Removed child object

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`removeChild`](../../Display/classes/Mesh.md#removechild)

***

***

### removeChildAt()

> **removeChildAt**(`index`): [`Mesh`](../../Display/classes/Mesh.md)

Defined in: [src/display/mesh/core/Object3DContainer.ts:318](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L318)

Removes the child object at the specified index from the container.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `index` | `number` | Index of the child object to remove |

#### Returns

[`Mesh`](../../Display/classes/Mesh.md)

Removed child object

#### Throws

Throws Error if no child exists at the provided index

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`removeChildAt`](../../Display/classes/Mesh.md#removechildat)

***

***

### setCastShadowRecursively()

> **setCastShadowRecursively**(`value?`): `void`

Defined in: [src/display/mesh/Mesh.ts:805](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L805)

Sets shadow casting for all objects in the hierarchy.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `value?` | `boolean` | `false` | Whether to cast (default: false) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setCastShadowRecursively`](../../Display/classes/Mesh.md#setcastshadowrecursively)

***

***

### setChildIndex()

> **setChildIndex**(`child`, `index`): `void`

Defined in: [src/display/mesh/core/Object3DContainer.ts:212](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L212)

Changes the index position of a child object.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child` | [`Mesh`](../../Display/classes/Mesh.md) | Child object to reposition |
| `index` | `number` | New index to assign |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setChildIndex`](../../Display/classes/Mesh.md#setchildindex)

***

***

### setEnableDebuggerRecursively()

> **setEnableDebuggerRecursively**(`enableDebugger?`): `void`

Defined in: [src/display/mesh/Mesh.ts:786](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L786)

Sets the debugger visibility for all objects in the hierarchy.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `enableDebugger?` | `boolean` | `false` | Whether to enable (default: false) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setEnableDebuggerRecursively`](../../Display/classes/Mesh.md#setenabledebuggerrecursively)

***

***

### setIgnoreFrustumCullingRecursively()

> **setIgnoreFrustumCullingRecursively**(`value?`): `void`

Defined in: [src/display/mesh/Mesh.ts:843](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L843)

Sets whether to ignore frustum culling for all objects in the hierarchy.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `value?` | `boolean` | `false` | Whether to ignore (default: false) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setIgnoreFrustumCullingRecursively`](../../Display/classes/Mesh.md#setignorefrustumcullingrecursively)

***

***

### setPosition()

> **setPosition**(`x`, `y?`, `z?`): `void`

Defined in: [src/display/mesh/Mesh.ts:969](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L969)

Sets the position.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x` | `number` | X coordinate |
| `y?` | `number` | Y coordinate (if omitted, same as x) |
| `z?` | `number` | Z coordinate (if omitted, same as x) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setPosition`](../../Display/classes/Mesh.md#setposition)

***

***

### setReceiveShadowRecursively()

> **setReceiveShadowRecursively**(`value?`): `void`

Defined in: [src/display/mesh/Mesh.ts:824](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L824)

Sets shadow receiving for all objects in the hierarchy.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `value?` | `boolean` | `false` | Whether to receive (default: false) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setReceiveShadowRecursively`](../../Display/classes/Mesh.md#setreceiveshadowrecursively)

***

***

### setRotation()

> **setRotation**(`rotationX`, `rotationY?`, `rotationZ?`): `void`

Defined in: [src/display/mesh/Mesh.ts:993](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L993)

Sets the rotation values. (degrees)

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `rotationX` | `number` | X-axis rotation |
| `rotationY?` | `number` | Y-axis rotation (if omitted, same as rotationX) |
| `rotationZ?` | `number` | Z-axis rotation (if omitted, same as rotationX) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setRotation`](../../Display/classes/Mesh.md#setrotation)

***

***

### setScale()

> **setScale**(`x`, `y?`, `z?`): `void`

Defined in: [src/display/mesh/Mesh.ts:945](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/Mesh.ts#L945)

Sets the scale.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x` | `number` | X-axis scale |
| `y?` | `number` | Y-axis scale (if omitted, same as x) |
| `z?` | `number` | Z-axis scale (if omitted, same as x) |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`setScale`](../../Display/classes/Mesh.md#setscale)

***

***

### swapChildren()

> **swapChildren**(`child1`, `child2`): `void`

Defined in: [src/display/mesh/core/Object3DContainer.ts:241](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L241)

Swaps the order (indices) of two child objects within the container.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `child1` | [`Mesh`](../../Display/classes/Mesh.md) | First child object |
| `child2` | [`Mesh`](../../Display/classes/Mesh.md) | Second child object |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`swapChildren`](../../Display/classes/Mesh.md#swapchildren)

***

***

### swapChildrenAt()

> **swapChildrenAt**(`index1`, `index2`): `void`

Defined in: [src/display/mesh/core/Object3DContainer.ts:267](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/Object3DContainer.ts#L267)

Swaps the child objects at the two specified indices.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `index1` | `number` | First index |
| `index2` | `number` | Second index |

#### Returns

`void`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`swapChildrenAt`](../../Display/classes/Mesh.md#swapchildrenat)

***

***

### worldToLocal()

> **worldToLocal**(`x`, `y`, `z`): \[`number`, `number`, `number`\]

Defined in: [src/display/mesh/core/MeshBase.ts:199](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/mesh/core/MeshBase.ts#L199)

Converts world space coordinates to this object's local space coordinates.

#### Example
```typescript
const localPos = mesh.worldToLocal(10, 5, 0);
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x` | `number` | World X coordinate |
| `y` | `number` | World Y coordinate |
| `z` | `number` | World Z coordinate |

#### Returns

\[`number`, `number`, `number`\]

Converted local coordinates `[x, y, z]`

#### Inherited from

[`Mesh`](../../Display/classes/Mesh.md).[`worldToLocal`](../../Display/classes/Mesh.md#worldtolocal)

</details>
