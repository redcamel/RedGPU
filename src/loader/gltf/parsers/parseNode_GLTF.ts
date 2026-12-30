import Mesh from "../../../display/mesh/Mesh";
import GLTFParseContext from "../core/GLTFParseContext";
import resolveNodeVisibility from "../core/resolveNodeVisibility";
import {GLTF, GlTfId, Node} from "../GLTF";
import GLTFLoader from "../GLTFLoader";
import parseMesh_GLTF from "./parseMesh_GLTF";
import parseTRSAndMATRIX_GLTF from "./parseTRSAndMATRIX_GLTF";

/**
 * [KO] glTF 노드의 하위 자식 노드를 재귀적으로 파싱하고 스킨 바인딩은 Pass 2 대기열에 적재합니다.
 * [EN] Recursively parses child nodes of a glTF node and enqueues skin bindings for Pass 2.
 *
 * @param gltfLoader -
 * [KO] 대상 `GLTFLoader` 인스턴스
 * [EN] Target `GLTFLoader` instance
 * @param gltfData -
 * [KO] 원본 `GLTF` 데이터 객체
 * [EN] Source `GLTF` data object
 * @param parentObject -
 * [KO] 자식 노드가 추가될 부모 `Mesh` 인스턴스
 * [EN] Parent `Mesh` instance to attach child nodes to
 * @param nodeInfo -
 * [KO] 현재 glTF 노드 정보 객체
 * [EN] Current glTF node information object
 * @param parseContext -
 * [KO] 현재 파싱 세션의 `GLTFParseContext` 인스턴스
 * [EN] `GLTFParseContext` instance for the current parse session
 */
const parseChildren = (
    gltfLoader: GLTFLoader,
    gltfData: GLTF,
    parentObject: Mesh,
    nodeInfo: Node,
    parseContext: GLTFParseContext
) => {
    if (nodeInfo.children) {
        const children = nodeInfo.children;
        const childCount = children.length;
        for (let i = 0; i < childCount; i++) {
            parseNode_GLTF(gltfLoader, gltfData, children[i], parentObject, parseContext);
        }
    }
};

const enqueueSkinIfPresent = (
    mesh: Mesh,
    nodeInfo: Node,
    parseContext: GLTFParseContext
) => {
    if ('skin' in nodeInfo && nodeInfo.skin !== undefined) {
        parseContext.pendingSkins.push({skinId: nodeInfo.skin, mesh});
    }
};

/**
 * [KO] glTF 노드 계층을 파싱하여 대응하는 메시 또는 그룹을 생성하고 `GLTFParseContext`에 등록합니다.
 * [EN] Parses the glTF node hierarchy to construct corresponding meshes or groups and registers them in `GLTFParseContext`.
 *
 * @param gltfLoader -
 * [KO] 대상 `GLTFLoader` 인스턴스
 * [EN] Target `GLTFLoader` instance
 * @param gltfData -
 * [KO] 원본 `GLTF` 데이터 객체
 * [EN] Source `GLTF` data object
 * @param nodeGlTfId -
 * [KO] 파싱할 노드의 glTF 식별자
 * [EN] glTF identifier of the node to parse
 * @param parentMesh -
 * [KO] 생성된 노드를 하위 자식으로 추가할 부모 `Mesh` 인스턴스
 * [EN] Parent `Mesh` instance to attach the parsed node to
 * @param parseContext -
 * [KO] 현재 파싱 세션의 `GLTFParseContext` 인스턴스
 * [EN] `GLTFParseContext` instance for the current parse session
 * @category GLTF
 */
const parseNode_GLTF = (
    gltfLoader: GLTFLoader,
    gltfData: GLTF,
    nodeGlTfId: GlTfId,
    parentMesh: Mesh,
    parseContext: GLTFParseContext
) => {
    const {redGPUContext} = gltfLoader;
    const {nodes: nodeData, meshes: meshData} = gltfData;
    if (!nodeData) return;
    const nodeInfo = nodeData[nodeGlTfId];
    if (!nodeInfo) return;
    const isVisible = resolveNodeVisibility(nodeInfo);
    const isSkinned = 'skin' in nodeInfo && nodeInfo.skin !== undefined;

    if ('mesh' in nodeInfo && nodeInfo.mesh !== undefined && meshData) {
        const meshGlTfId = nodeInfo.mesh;
        const meshes = parseMesh_GLTF(
            gltfLoader,
            gltfData,
            meshData[meshGlTfId],
            meshGlTfId,
            nodeGlTfId,
            isSkinned,
            parseContext
        );
        parseContext.nodeMeshesMap.set(nodeGlTfId, meshes);
        const meshCount = meshes.length;
        if (meshCount === 1) {
            const mesh = meshes[0];
            mesh.visible = isVisible;
            parentMesh.addChild(mesh);
            parseContext.nodeObjectMap.set(nodeGlTfId, mesh);
            parseTRSAndMATRIX_GLTF(mesh, nodeInfo);
            parseChildren(gltfLoader, gltfData, mesh, nodeInfo, parseContext);
            enqueueSkinIfPresent(mesh, nodeInfo, parseContext);
        } else if (meshCount > 1) {
            const group = new Mesh(redGPUContext);
            if (nodeInfo.name) group.name = nodeInfo.name;
            group.visible = isVisible;
            parentMesh.addChild(group);
            parseContext.nodeObjectMap.set(nodeGlTfId, group);
            parseTRSAndMATRIX_GLTF(group, nodeInfo);
            for (let i = 0; i < meshCount; i++) {
                const mesh = meshes[i];
                group.addChild(mesh);
                enqueueSkinIfPresent(mesh, nodeInfo, parseContext);
            }
            parseChildren(gltfLoader, gltfData, group, nodeInfo, parseContext);
        }
    } else {
        let targetGroup = parseContext.nodeObjectMap.get(nodeGlTfId);
        if (!targetGroup) {
            targetGroup = new Mesh(redGPUContext);
            parentMesh.addChild(targetGroup);
            if (nodeInfo['name']) targetGroup['name'] = nodeInfo['name'];
        }
        parseContext.nodeObjectMap.set(nodeGlTfId, targetGroup);
        targetGroup.visible = isVisible;
        parseTRSAndMATRIX_GLTF(targetGroup, nodeInfo);
        parseChildren(gltfLoader, gltfData, targetGroup, nodeInfo, parseContext);
        enqueueSkinIfPresent(targetGroup, nodeInfo, parseContext);
    }
};
export default parseNode_GLTF;
