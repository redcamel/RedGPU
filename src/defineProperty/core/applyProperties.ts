/**
 * [KO] 프로퍼티를 정의할 대상 클래스 생성자 또는 프로토타입 보유 객체 타입입니다.
 * [EN] Target class constructor or prototype-bearing object type to define properties on.
 *
 * @category DefineProperty
 */
export type DefinePropertyTarget = { prototype: object };

/**
 * [KO] `applyProperties`에 전달할 키 기반 설정 객체 인터페이스입니다.
 * [EN] Key-based configuration object interface passed to `applyProperties`.
 *
 * @category DefineProperty
 */
export interface DefinePropertyKeyInfo {
    /**
     * [KO] 대상 프로토타입에 정의할 프로퍼티 키 이름
     * [EN] Property key name to define on the target prototype
     */
    key: string;
}

/**
 * [KO] 대상 클래스의 프로토타입에 속성 디스크립터를 동적으로 정의합니다.
 * [EN] Dynamically defines property descriptors on the prototype of the target class.
 *
 * @param target -
 * [KO] 속성을 정의할 대상 클래스 생성자
 * [EN] Target class constructor to define properties on
 * @param keys -
 * [KO] 속성 정의 정보 (단일 설정 객체 또는 설정 배열)
 * [EN] Property definition information (single configuration object or array)
 * @param definer -
 * [KO] 속성 디스크립터를 생성하는 정의 함수
 * [EN] Definer function that creates property descriptors
 * @category DefineProperty
 */
const applyProperties = <T extends DefinePropertyKeyInfo>(
    target: DefinePropertyTarget,
    keys: T | T[],
    definer: (info: T) => PropertyDescriptor
) => {
    const keyList = Array.isArray(keys) ? keys : [keys];
    keyList.forEach(keyInfo => {
        Object.defineProperty(target.prototype, keyInfo.key, definer(keyInfo));
    });
};

export default applyProperties;
