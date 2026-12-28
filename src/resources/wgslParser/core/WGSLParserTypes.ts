import type {VariableInfo} from "wgsl_reflect";
import type ShaderVariantGenerator from "./ShaderVariantGenerator";
import type {TypedArrayConstructor, TypeUniform} from "./WGSLUniformTypes";

/**
 * [KO] WGSL 구조체 멤버 레이아웃 정보 인터페이스입니다.
 * [EN] Interface describing a WGSL struct member layout.
 *
 * @category WGSL
 */
export interface WGSLStructMemberInfo {
    /**
     * [KO] 구조체 시작 바이트 오프셋
     * [EN] Starting byte offset within the struct
     */
    startOffset: number;
    /**
     * [KO] 버퍼 전체 기준 유니폼 바이트 오프셋
     * [EN] Uniform byte offset relative to the buffer root
     */
    uniformOffset: number;
    /**
     * [KO] 현재 구조체 내부 데이터 기준 바이트 오프셋
     * [EN] Byte offset relative to the current struct data
     */
    uniformOffsetForData: number;
    /**
     * [KO] 구조체 끝 바이트 오프셋
     * [EN] Ending byte offset within the struct
     */
    endOffset: number;
    /**
     * [KO] 중첩 구조체 멤버 맵 (리프 멤버는 빈 동결 객체)
     * [EN] Nested struct member map (empty frozen object for leaf members)
     */
    members: Record<string, WGSLStructMemberInfo>;
    /**
     * [KO] 구조체 배열인 경우 요소별 멤버 오프셋 목록
     * [EN] Per-element member offset list for arrays of structs
     */
    memberList?: Record<string, WGSLStructMemberInfo>[];
    /**
     * [KO] WGSL 유니폼 타입 메타데이터
     * [EN] WGSL uniform type metadata
     */
    typeInfo?: TypeUniform;
    /**
     * [KO] 데이터 기록용 TypedArray 생성자
     * [EN] TypedArray constructor for writing data
     */
    View?: TypedArrayConstructor;
    /**
     * [KO] 배열 요소 간 바이트 스트라이드
     * [EN] Byte stride between array elements
     */
    stride?: number;
    /**
     * [KO] 배열 타입 여부
     * [EN] Whether the member is an array type
     */
    isArray?: boolean;

    [key: string]: unknown;
}

/**
 * [KO] WGSL 구조체 포맷 정보 인터페이스입니다.
 * [EN] Interface describing a WGSL struct format.
 *
 * @category WGSL
 */
export interface WGSLStructFormat {
    /**
     * [KO] 구조체 전체 바이트 크기
     * [EN] Total byte size of the struct
     */
    size: number;
    /**
     * [KO] 구조체 멤버 레이아웃 맵
     * [EN] Map of struct member layouts
     */
    members: Record<string, WGSLStructMemberInfo>;

    [key: string]: unknown;
}

/**
 * [KO] WGSL 스토리지·유니폼 변수의 파싱된 타입 정보 인터페이스입니다.
 * [EN] Interface describing parsed type information for WGSL storage/uniform variables.
 *
 * @category WGSL
 */
export interface WGSLParsedTypeInfo {
    /**
     * [KO] WGSL 타입 이름
     * [EN] WGSL type name
     */
    name: string;
    /**
     * [KO] 타입 바이트 크기
     * [EN] Type byte size
     */
    size: number;
    /**
     * [KO] 스토리지 접근 권한 (read / write / read_write 등)
     * [EN] Storage access mode (e.g., read / write / read_write)
     */
    access?: string;
    /**
     * [KO] 구조체 멤버 레이아웃 맵 (구조체 타입인 경우)
     * [EN] Map of struct member layouts (when struct type)
     */
    members?: Record<string, WGSLStructMemberInfo>;
    /**
     * [KO] 배열 또는 템플릿의 내부 요소 포맷 정보
     * [EN] Element format information for array or template types
     */
    format?: WGSLParsedTypeInfo;

    [key: string]: unknown;
}

/**
 * [KO] 파싱된 WGSL 유니폼 버퍼 리플렉션 정보입니다.
 * [EN] Parsed WGSL uniform buffer reflection information.
 *
 * @category WGSL
 */
export interface WGSLUniformBufferInfo {
    name: string;
    members: Record<string, WGSLStructMemberInfo>;
    startOffset: number;
    endOffset: number;
    arrayBufferByteLength: number;
    stride: number;
    group?: number;
    binding?: number;

    [key: string]: unknown;
}

/**
 * [KO] 파싱된 WGSL 스토리지 버퍼 리플렉션 정보입니다.
 * [EN] Parsed WGSL storage buffer reflection information.
 *
 * @category WGSL
 */
export interface WGSLStorageBufferInfo {
    name: string;
    members: Record<string, WGSLStructMemberInfo>;
    startOffset: number;
    endOffset: number;
    arrayBufferByteLength: number;
    stride: number;
    access: string;
    type: WGSLParsedTypeInfo;
    group?: number;
    binding?: number;

    [key: string]: unknown;
}

/**
 * [KO] 파싱된 WGSL 구조체 정의 리플렉션 정보입니다.
 * [EN] Parsed WGSL struct definition reflection information.
 *
 * @category WGSL
 */
export interface WGSLStructInfo {
    name: string;
    members: Record<string, WGSLStructMemberInfo>;
    startOffset: number;
    endOffset: number;
    arrayBufferByteLength: number;

    [key: string]: unknown;
}

/**
 * [KO] WGSL 리플렉션 캐시 엔트리 인터페이스입니다.
 * [EN] Interface representing a cached WGSL reflection entry.
 *
 * @category WGSL
 */
export interface WGSLReflectCacheEntry {
    uniforms: Record<string, WGSLUniformBufferInfo>;
    storage: Record<string, WGSLStorageBufferInfo>;
    structs: Record<string, WGSLStructInfo>;
    samplers: VariableInfo[];
    textures: VariableInfo[];
    vertexEntries: string[];
    fragmentEntries: string[];
    computeEntries: string[];
}

/**
 * [KO] `WGSLParser.parse()`의 최종 반환 결과 인터페이스입니다.
 * [EN] Final result interface returned by `WGSLParser.parse()`.
 *
 * @category WGSL
 */
export interface WGSLParsedResult extends WGSLReflectCacheEntry {
    defaultSource: string;
    shaderSourceVariant: ShaderVariantGenerator;
    conditionalBlocks: string[];
}

/**
 * [KO] `WGSLParser.registerLibrary()`에 등록할 확장 WGSL 셰이더 라이브러리 타입입니다.
 * [EN] Type for extension WGSL shader libraries registered via `WGSLParser.registerLibrary()`.
 *
 * @category WGSL
 */
export type WGSLExtensionLibrary = Record<string, unknown>;
