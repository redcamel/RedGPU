export interface InterleavedAttributeInfo {
    attributeName: string;
    shaderLocation: number;
    offset: number;
    format: string;
}

export interface InterleavedStructInfo {
    arrayStride: number;
    attributes: InterleavedAttributeInfo[];
}

export interface BufferLike {
    gpuBuffer?: GPUBuffer;
    data?: ArrayBuffer | ArrayBufferView;
    label?: string | number;
    name?: string;
    size?: number;
    usage?: number;
    vertexCount?: number;
    stride?: number;
    triangleCount?: number;
    interleavedStruct?: InterleavedStructInfo;
}

export interface BufferResourceItem extends BufferLike {
    buffer?: BufferLike;
    isRaw?: boolean;
    uuid?: string | number;
    label?: string | number;
    useNum?: number;
}

export interface TextureResourceItem {
    uuid?: string | number;
    label?: string | number;
    src?: string;
    srcList?: string[];
    cacheKey?: string;
    useNum?: number;
    texture?: {
        gpuTexture?: GPUTexture | null;
        videoMemorySize?: number;
    };
}

export interface GBufferEntryInfo {
    texture?: GPUTexture;
    resolveTexture?: GPUTexture;
}

export type ResourcePreviewItem = TextureResourceItem | BufferResourceItem;
