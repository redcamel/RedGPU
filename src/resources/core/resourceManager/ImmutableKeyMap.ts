/**
 * [KO] 한 번 등록된 키의 값을 변경할 수 없는 불변 키 맵 클래스입니다.
 * [EN] Map class with immutable keys whose values cannot be changed once set.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Resource
 */
class ImmutableKeyMap<K = unknown, V = unknown> extends Map<K, V> {
    /**
     * [KO] ImmutableKeyMap 인스턴스를 생성합니다.
     * [EN] Creates an ImmutableKeyMap instance.
     *
     * @param initValues -
     * [KO] 초기 `[key, value]` 엔트리 배열
     * [EN] Initial `[key, value]` entry array
     */
    constructor(initValues: readonly (readonly [K, V])[] = []) {
        super();
        initValues?.forEach(([key, value]) => super.set(key, value));
    }

    /**
     * [KO] 새로운 키와 값을 등록합니다. 이미 존재하는 키의 값은 변경할 수 없습니다.
     * [EN] Sets a new key and value. Values of existing keys cannot be modified.
     *
     * @param key -
     * [KO] 등록할 키
     * [EN] Key to register
     * @param value -
     * [KO] 등록할 값
     * [EN] Value to register
     * @returns
     * [KO] 현재 `ImmutableKeyMap` 인스턴스
     * [EN] Current `ImmutableKeyMap` instance
     * @throws
     * [KO] 이미 존재하는 키에 값을 설정하려 할 때 Error 발생
     * [EN] Throws Error when attempting to change the value of an existing key
     */
    set(key: K, value: V): this {
        if (this.has(key)) {
            throw new Error("Cannot change the value of an existing key");
        } else {
            return super.set(key, value);
        }
    }
}

Object.freeze(ImmutableKeyMap);
export default ImmutableKeyMap;
