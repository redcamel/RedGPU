import applyProperties, {type DefinePropertyTarget} from "../../core/applyProperties";
import defineProperty_SETTING from "../../core/defineProperty_SETTING";
import BitmapTexture from "../../../resources/texture/BitmapTexture";
import ANoiseTexture from "../../../resources/texture/noiseTexture/core/ANoiseTexture";
import HDRTexture from "../../../resources/texture/hdr/HDRTexture";
import ADirectTexture from "../../../resources/texture/core/ADirectTexture";
import updateTargetUniform, {type UniformUpdateTarget} from "../../core/updateTargetUniform";

type Texture2DTarget = UniformUpdateTarget & {
    updateTexture: (prevTexture: Texture2DSource | null | undefined, texture: Texture2DSource | null) => void;
} & Record<symbol, Texture2DSource | null | undefined>;

/**
 * [KO] 머티리얼의 2D 텍스처 슬롯에 바인딩 가능한 공용 2D 텍스처 타입입니다.
 * [EN] Common 2D texture union type bindable to material 2D texture slots.
 * @category DefineProperty
 */
export type Texture2DSource = BitmapTexture | ANoiseTexture | HDRTexture | ADirectTexture;

/**
 * [KO] `defineTexture` 함수에 전달할 속성 정의 옵션 인터페이스입니다.
 * [EN] Interface for property definition options passed to the `defineTexture` function.
 *
 * @category DefineProperty
 */
export interface DefineTextureInfo {
    /**
     * [KO] 대상 객체 프로토타입에 정의할 속성 키 이름
     * [EN] Property key name to define on the target object's prototype
     */
    key: string;
}

function createSetter(propertyKey: string, symbol: symbol) {
    const useKey = `use${propertyKey.charAt(0).toUpperCase()}${propertyKey.substring(1)}`;
    return function (this: Texture2DTarget, texture: Texture2DSource | null) {
        const prevTexture = this[symbol];
        this[symbol] = texture;
        this.updateTexture(prevTexture, texture);

        if (useKey in this) {
            Reflect.set(this, useKey, Boolean(texture));
        }
        updateTargetUniform(this, useKey, texture ? 1 : 0);
    };
}

function defineTexture_func(propertyInfo: DefineTextureInfo) {
    const {key} = propertyInfo;
    const symbol = Symbol(key);
    return {
        get: function (this: Texture2DTarget): Texture2DSource | null | undefined {
            return this[symbol];
        },
        set: createSetter(key, symbol),
        ...defineProperty_SETTING,
    };
}

/**
 * [KO] 지정된 대상의 프로토타입에 GPU 바인드 그룹 및 유니폼 버퍼와 연동되는 텍스처 속성을 정의합니다.
 * [EN] Defines texture properties on the target's prototype that synchronize with GPU bind groups and uniform buffers.
 *
 * [KO] 텍스처 변경 시 대상의 `updateTexture(prevTexture, texture)`를 호출하며, `use{Key}` 속성이 존재하면 불리언 상태와 유니폼 값(1 또는 0)을 자동 갱신합니다.
 * [EN] Invokes `updateTexture(prevTexture, texture)` on the target when changed, and automatically updates the boolean state and uniform value (1 or 0) if a corresponding `use{Key}` property exists.
 *
 * ### Example
 * ```typescript
 * // [KO] 단일 텍스처 속성 정의
 * // [EN] Define a single texture property
 * RedGPU.DefineGPUProperty.defineTexture(MyMaterial, { key: 'diffuseTexture' });
 *
 * // [KO] 다중 텍스처 속성 일괄 정의
 * // [EN] Define multiple texture properties at once
 * RedGPU.DefineGPUProperty.defineTexture(MyMaterial, [
 *   { key: 'diffuseTexture' },
 *   { key: 'normalTexture' }
 * ]);
 * ```
 *
 * @param target -
 * [KO] 속성을 정의할 대상 클래스 또는 프로토타입
 * [EN] Target class or prototype to define properties on
 * @param defineInfo -
 * [KO] 단일 `DefineTextureInfo` 설정 또는 설정 배열
 * [EN] Single `DefineTextureInfo` configuration or an array of configurations
 * @category DefineProperty
 */
const defineTexture = (target: DefinePropertyTarget, defineInfo: DefineTextureInfo | DefineTextureInfo[]) => applyProperties(target, defineInfo, defineTexture_func);

Object.freeze(defineTexture);
export default defineTexture;
