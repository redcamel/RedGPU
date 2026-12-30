import ShaderLibrary from "../../../systemCodeManager/ShaderLibrary";
import WGSLParser from "../../wgslParser/WGSLParser";
import type {
    WGSLParsedResult,
    WGSLParsedTypeInfo,
    WGSLStructFormat,
    WGSLStructMemberInfo
} from "../../wgslParser/core/WGSLParserTypes";
import vertexSourcePbrInput from "../../../display/mesh/shader/meshVertexPbr_input.wgsl";
import vertexSourcePbrOutput from "../../../display/mesh/shader/meshVertexPbr_output.wgsl";
import vertexSourcePbr from "../../../display/mesh/shader/meshVertexPbr.wgsl";
import vertexSourceInput from "../../../display/mesh/shader/meshVertex_input.wgsl";
import vertexSourceOutput from "../../../display/mesh/shader/meshVertex_output.wgsl";
import vertexSource from "../../../display/mesh/shader/meshVertex.wgsl";

export type {
    WGSLParsedResult,
    WGSLStructFormat,
    WGSLStructMemberInfo
};

const requireStructFormat = (name: string, format: WGSLParsedTypeInfo | undefined): WGSLStructFormat => {
    if (!format || !format.members) {
        throw new Error(`[MeshShaderPresetCache] Missing struct format for "${name}".`);
    }
    return {
        ...format,
        size: format.size,
        members: format.members
    };
};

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
    #shaderInfoPBR: WGSLParsedResult;
    #shaderInfoBasic: WGSLParsedResult;
    #shaderInfoOnlyFragmentPBR: WGSLParsedResult;
    #shaderInfoOnlyVertexPBR: WGSLParsedResult;
    #globalVertexStruct: WGSLStructFormat;
    #globalFragmentStructPBR: WGSLStructFormat;
    #globalFragmentStructBuiltIn: WGSLStructFormat;

    /**
     * [KO] MeshShaderPresetCache 인스턴스를 생성하고 메시 셰이더 변형 및 전역 구조체를 파싱합니다.
     * [EN] Creates a MeshShaderPresetCache instance and parses mesh shader variants and global structs.
     *
     * @param wgslParser -
     * [KO] `WGSLParser` 인스턴스
     * [EN] `WGSLParser` instance
     */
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
        this.#globalVertexStruct = requireStructFormat('globalVertexSSBO', systemShaderInfo.storage.globalVertexSSBO.type.format);
        this.#globalFragmentStructPBR = requireStructFormat('globalFragmentSSBO_PBR', systemShaderInfo.storage.globalFragmentSSBO_PBR.type.format);
        this.#globalFragmentStructBuiltIn = requireStructFormat('globalFragmentSSBO_BuiltIn', systemShaderInfo.storage.globalFragmentSSBO_BuiltIn.type.format);
    }

    /**
     * [KO] PBR 메시 정점 셰이더 파싱 결과를 반환합니다.
     * [EN] Returns the parsed PBR mesh vertex shader result.
     */
    get shaderInfoPBR(): WGSLParsedResult {
        return this.#shaderInfoPBR;
    }

    /**
     * [KO] 기본 메시 정점 셰이더 파싱 결과를 반환합니다.
     * [EN] Returns the parsed basic mesh vertex shader result.
     */
    get shaderInfoBasic(): WGSLParsedResult {
        return this.#shaderInfoBasic;
    }

    /**
     * [KO] 프래그먼트 전용 PBR 메시 정점 셰이더 파싱 결과를 반환합니다.
     * [EN] Returns the parsed fragment-only PBR mesh vertex shader result.
     */
    get shaderInfoOnlyFragmentPBR(): WGSLParsedResult {
        return this.#shaderInfoOnlyFragmentPBR;
    }

    /**
     * [KO] 정점 전용 PBR 메시 정점 셰이더 파싱 결과를 반환합니다.
     * [EN] Returns the parsed vertex-only PBR mesh vertex shader result.
     */
    get shaderInfoOnlyVertexPBR(): WGSLParsedResult {
        return this.#shaderInfoOnlyVertexPBR;
    }

    /**
     * [KO] 전역 정점 구조체(`globalVertexSSBO`) 포맷 정보를 반환합니다.
     * [EN] Returns the global vertex struct (`globalVertexSSBO`) format info.
     */
    get globalVertexStruct(): WGSLStructFormat {
        return this.#globalVertexStruct;
    }

    /**
     * [KO] PBR 전역 프래그먼트 구조체(`globalFragmentSSBO_PBR`) 포맷 정보를 반환합니다.
     * [EN] Returns the PBR global fragment struct (`globalFragmentSSBO_PBR`) format info.
     */
    get globalFragmentStructPBR(): WGSLStructFormat {
        return this.#globalFragmentStructPBR;
    }

    /**
     * [KO] 빌트인 전역 프래그먼트 구조체(`globalFragmentSSBO_BuiltIn`) 포맷 정보를 반환합니다.
     * [EN] Returns the built-in global fragment struct (`globalFragmentSSBO_BuiltIn`) format info.
     */
    get globalFragmentStructBuiltIn(): WGSLStructFormat {
        return this.#globalFragmentStructBuiltIn;
    }
}

Object.freeze(MeshShaderPresetCache);
export default MeshShaderPresetCache;
