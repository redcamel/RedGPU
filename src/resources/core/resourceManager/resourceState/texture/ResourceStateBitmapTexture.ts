import type BitmapTexture from "../../../../texture/BitmapTexture";
import type ADirectTexture from "../../../../texture/core/ADirectTexture";
import type ANoiseTexture from "../../../../texture/noiseTexture/core/ANoiseTexture";
import type TextureArray from "../../../../texture/TextureArray";

/**
 * [KO] 2D 비트맵 텍스처(`BitmapTexture`, `ANoiseTexture`, `ADirectTexture`, `TextureArray`)의 리소스 관리 상태를 나타내는 클래스입니다.
 * [EN] Class representing the resource management state of 2D bitmap textures (`BitmapTexture`, `ANoiseTexture`, `ADirectTexture`, `TextureArray`).
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Resource
 */
class ResourceStateBitmapTexture {
    /**
     * [KO] 관리 대상 텍스처 인스턴스
     * [EN] Managed texture instance
     */
    texture: BitmapTexture | ANoiseTexture | ADirectTexture | TextureArray
    /**
     * [KO] 텍스처 소스 경로
     * [EN] Texture source path
     */
    src: string
    /**
     * [KO] 리소스 캐시 키
     * [EN] Resource cache key
     */
    cacheKey: string
    /**
     * [KO] 리소스 참조 횟수
     * [EN] Resource reference count
     */
    useNum: number = 0
    /**
     * [KO] 고유 식별자(UUID)
     * [EN] Unique identifier (UUID)
     */
    uuid: string | number

    /**
     * [KO] ResourceStateBitmapTexture 인스턴스를 생성합니다.
     * [EN] Creates a ResourceStateBitmapTexture instance.
     *
     * @param texture -
     * [KO] 관리할 텍스처 인스턴스
     * [EN] Texture instance to manage
     */
    constructor(texture: BitmapTexture | ANoiseTexture | ADirectTexture | TextureArray) {
        this.texture = texture
        this.src = 'src' in texture ? texture.src : ''
        this.cacheKey = texture.cacheKey
        this.useNum = 0
        this.uuid = texture.uuid
    }
}

Object.freeze(ResourceStateBitmapTexture);
export default ResourceStateBitmapTexture;
