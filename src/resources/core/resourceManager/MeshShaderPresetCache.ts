import ShaderLibrary from "../../../systemCodeManager/ShaderLibrary";
import WGSLParser from "../../wgslParser/WGSLParser";
import vertexSourcePbrInput from "../../../display/mesh/shader/meshVertexPbr_input.wgsl";
import vertexSourcePbrOutput from "../../../display/mesh/shader/meshVertexPbr_output.wgsl";
import vertexSourcePbr from "../../../display/mesh/shader/meshVertexPbr.wgsl";
import vertexSourceInput from "../../../display/mesh/shader/meshVertex_input.wgsl";
import vertexSourceOutput from "../../../display/mesh/shader/meshVertex_output.wgsl";
import vertexSource from "../../../display/mesh/shader/meshVertex.wgsl";

/**
 * [KO] WGSL 파서 결과 타입입니다.
 * [EN] Result type returned by `WGSLParser.parse()`.
 *
 * @category Resource
 */
export type WGSLParsedResult = ReturnType<WGSLParser['parse']>;

type TypedArrayViewConstructor =
    | Int8ArrayConstructor
    | Uint8ArrayConstructor
    | Uint8ClampedArrayConstructor
    | Int16ArrayConstructor
    | Uint16ArrayConstructor
    | Int32ArrayConstructor
    | Uint32ArrayConstructor
    | Float32ArrayConstructor
    | Float64ArrayConstructor;

/**
 * [KO] WGSL 구조체 멤버 레이아웃 정보 인터페이스입니다.
 * [EN] Interface describing a WGSL struct member layout.
 *
 * @category Resource
 */
export interface WGSLStructMemberInfo {
    startOffset: number;
    uniformOffset: number;
    uniformOffsetForData: number;
    endOffset: number;
    members: Record<string, WGSLStructMemberInfo>;
    View?: TypedArrayViewConstructor;
    stride?: number;
    isArray?: boolean;

    [key: string]: unknown;
}

/**
 * [KO] WGSL 전역 구조체 포맷 정보 인터페이스입니다.
 * [EN] Interface describing a WGSL global struct format.
 *
 * @category Resource
 */
export interface WGSLStructFormat {
    size: number;
    members: Record<string, WGSLStructMemberInfo>;

    [key: string]: unknown;
}

/**
 * [KO] 메시 기본 정점 셰이더 변형 및 전역 `SYSTEM_UNIFORM` 구조체 파싱 결과를 캐싱하는 내부 클래스입니다.
 * [EN] Internal cache class storing parsed mesh vertex shader variants and global `SYSTEM_UNIFORM` struct formats.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Resource
 */
class MeshShaderPresetCache {
    readonly #shaderInfoPBR: WGSLParsedResult;
    readonly #shaderInfoBasic: WGSLParsedResult;
    readonly #shaderInfoOnlyFragmentPBR: WGSLParsedResult;
    readonly #shaderInfoOnlyVertexPBR: WGSLParsedResult;
    readonly #globalVertexStruct: WGSLStructFormat;
    readonly #globalFragmentStructPBR: WGSLStructFormat;
    readonly #globalFragmentStructBuiltIn: WGSLStructFormat;

    constructor(wgslParser: WGSLParser) {
        this.#shaderInfoPBR = wgslParser.parse('MESH_PBR', [
            vertexSourcePbrInput, vertexSourcePbrOutput, vertexSourcePbr,
        ].join("\n"));

        this.#shaderInfoBasic = wgslParser.parse('MESH_BASIC', [
            vertexSourceInput, vertexSourceOutput, vertexSource,
        ].join("\n"));

        const vertexSourceOnlyFragmentPbr = vertexSource.replace(
            'return output;',
            `    output.uv1 = transformedUV;

    // Scale calculations (KHR_materials_volume thickness/attenuation scaling)
    let gu_localMatrix = gu_matrixList.localMatrix;
    let nodeScaleX = length(gu_localMatrix[0].xyz);
    let nodeScaleY = length(gu_localMatrix[1].xyz);
    let nodeScaleZ = length(gu_localMatrix[2].xyz);
    let volumeScaleX = length(gu_modelMatrix[0].xyz);
    let volumeScaleY = length(gu_modelMatrix[1].xyz);
    let volumeScaleZ = length(gu_modelMatrix[2].xyz);
    output.localNodeScale_volumeScale = vec2<f32>(
        pow(nodeScaleX * nodeScaleY * nodeScaleZ, 1.0 / 3.0),
        pow(volumeScaleX * volumeScaleY * volumeScaleZ, 1.0 / 3.0)
    );

    return output;`
        );

        this.#shaderInfoOnlyFragmentPBR = wgslParser.parse('MESH_ONLY_FRAGMENT_PBR', [
            vertexSourceInput, vertexSourcePbrOutput, vertexSourceOnlyFragmentPbr,
        ].join("\n"));

        this.#shaderInfoOnlyVertexPBR = wgslParser.parse('MESH_ONLY_VERTEX_PBR', [
            vertexSourcePbrInput, vertexSourceOutput, vertexSource,
        ].join("\n"));

        const systemShaderInfo = wgslParser.parse('VIEW3D_SYSTEM_UNIFORM', ShaderLibrary.SYSTEM_UNIFORM);
        this.#globalVertexStruct = systemShaderInfo.storage.globalVertexSSBO.type.format;
        this.#globalFragmentStructPBR = systemShaderInfo.storage.globalFragmentSSBO_PBR.type.format;
        this.#globalFragmentStructBuiltIn = systemShaderInfo.storage.globalFragmentSSBO_BuiltIn.type.format;
    }

    get shaderInfoPBR(): WGSLParsedResult {
        return this.#shaderInfoPBR;
    }

    get shaderInfoBasic(): WGSLParsedResult {
        return this.#shaderInfoBasic;
    }

    get shaderInfoOnlyFragmentPBR(): WGSLParsedResult {
        return this.#shaderInfoOnlyFragmentPBR;
    }

    get shaderInfoOnlyVertexPBR(): WGSLParsedResult {
        return this.#shaderInfoOnlyVertexPBR;
    }

    get globalVertexStruct(): WGSLStructFormat {
        return this.#globalVertexStruct;
    }

    get globalFragmentStructPBR(): WGSLStructFormat {
        return this.#globalFragmentStructPBR;
    }

    get globalFragmentStructBuiltIn(): WGSLStructFormat {
        return this.#globalFragmentStructBuiltIn;
    }
}

Object.freeze(MeshShaderPresetCache);
export default MeshShaderPresetCache;
