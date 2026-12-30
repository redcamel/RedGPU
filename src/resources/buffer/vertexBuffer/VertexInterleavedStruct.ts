import consoleAndThrowError from "../../../utils/consoleAndThrowError";
import VertexInterleavedStructElement from "./core/VertexInterleavedStructElement";
import {TypeInterleave} from "./VertexInterleaveType";

/**
 * [KO] 인터리브 정점 버퍼의 개별 GPU 정점 속성 메타데이터 인터페이스입니다.
 * [EN] Metadata interface for an individual GPU vertex attribute in an interleaved vertex buffer.
 * @category Buffer
 */
export interface VertexInterleavedAttribute extends GPUVertexAttribute {
    /**
     * [KO] 정점 속성 이름
     * [EN] Vertex attribute name
     */
    attributeName: string;
}

/**
 * [KO] 정점 속성을 인터리브(Interleaved) 방식으로 배치하기 위한 구조를 정의하는 클래스입니다.
 * [EN] Class that defines a structure for arranging vertex attributes in an interleaved manner.
 *
 * ### Example
 * ```typescript
 * const struct = new RedGPU.Resource.VertexInterleavedStruct({
 *   position: RedGPU.Resource.VertexInterleaveType.float32x3,
 *   uv: RedGPU.Resource.VertexInterleaveType.float32x2
 * });
 * ```
 * @category Buffer
 */
export default class VertexInterleavedStruct {
    #define: Record<string, VertexInterleavedStructElement>;
    #name: string = ''
    #attributes: VertexInterleavedAttribute[] = []
    #arrayStride: number = 0

    /**
     * [KO] VertexInterleavedStruct 인스턴스를 생성합니다.
     * [EN] Creates a VertexInterleavedStruct instance.
     *
     * @param attributes -
     * [KO] 속성 정의 맵 (`Record<string, TypeInterleave>`)
     * [EN] Attribute definition map (`Record<string, TypeInterleave>`)
     * @param name -
     * [KO] 구조 이름 (기본값: 빈 문자열)
     * [EN] Structure name (default: empty string)
     */
    constructor(attributes: Record<string, TypeInterleave>, name: string = '') {
        this.#name = name;
        this.#define = this.#initializeDefine(attributes);
        this.#initializeAttributes();
    }

    /**
     * [KO] 구조의 레이블(이름)을 반환합니다.
     * [EN] Returns the label (name) of the structure.
     *
     * @returns
     * [KO] 구조 레이블
     * [EN] Structure label
     */
    get label(): string {
        return this.#name;
    }

    /**
     * [KO] GPU 정점 속성 배열을 반환합니다.
     * [EN] Returns the array of GPU vertex attributes.
     *
     * @returns
     * [KO] 정점 속성 배열
     * [EN] Vertex attributes array
     */
    get attributes(): VertexInterleavedAttribute[] {
        return this.#attributes;
    }

    /**
     * [KO] 전체 stride(바이트 크기)를 반환합니다.
     * [EN] Returns the total stride (byte size).
     *
     * @returns
     * [KO] 전체 stride 바이트 크기
     * [EN] Total stride byte size
     */
    get arrayStride(): number {
        return this.#arrayStride;
    }

    /**
     * [KO] 내부 속성 정의 맵 복사본을 반환합니다.
     * [EN] Returns a copy of the internal attribute definition map.
     *
     * @returns
     * [KO] 속성 정의 맵 (`Record<string, VertexInterleavedStructElement>`)
     * [EN] Attribute definition map (`Record<string, VertexInterleavedStructElement>`)
     */
    get define(): Record<string, VertexInterleavedStructElement> {
        return {...this.#define};
    }

    /**
     * [KO] 특정 속성의 float 단위 오프셋 인덱스를 반환합니다.
     * [EN] Returns the offset index in float units of a specific attribute.
     *
     * @param attributeName -
     * [KO] 속성 이름
     * [EN] Attribute name
     * @returns
     * [KO] float 단위 오프셋
     * [EN] Offset in float units
     */
    getAttributeOffset(attributeName: string): number {
        const attribute = this.#attributes.find(attr => attr.attributeName === attributeName);
        if (!attribute) {
            consoleAndThrowError(`Attribute not found: ${attributeName}`);
        }
        return attribute.offset / 4;
    }

    #initializeDefine(attributes: Record<string, TypeInterleave>) {
        let temp: Record<string, VertexInterleavedStructElement> = {};
        for (const attributeName in attributes) {
            const gpuVertexFormat = attributes[attributeName];
            const attributeStride = gpuVertexFormat.stride;
            temp[attributeName] = new VertexInterleavedStructElement(attributeName, attributeStride, gpuVertexFormat)
            if (attributeStride % 4 !== 0) {
                consoleAndThrowError(`Invalid attribute stride: ${attributeStride}`);
            }
        }
        return temp;
    }

    #initializeAttributes() {
        this.#arrayStride = 0;
        this.#attributes = [];
        for (const [attributeName, {attributeStride, interleaveType}] of Object.entries(this.#define)) {
            this.#attributes.push({
                attributeName,
                shaderLocation: this.#attributes.length,
                offset: this.#arrayStride,
                format: interleaveType.gpuVertexFormat
            });
            this.#arrayStride += attributeStride;
        }
    }
}
Object.freeze(VertexInterleavedStruct);
