import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import LINE_TYPE from '../../../src/display/line/LINE_TYPE';
import Line2D from '../../../src/display/line/Line2D';
import Line3D from '../../../src/display/line/Line3D';
import Sprite2D from '../../../src/display/sprites/sprite2D/Sprite2D';
import Sprite3D from '../../../src/display/sprites/sprite3D/Sprite3D';
import SpriteSheet2D from '../../../src/display/sprites/spriteSheets/spriteSheet2D/SpriteSheet2D';
import SpriteSheet3D from '../../../src/display/sprites/spriteSheets/spriteSheet3D/SpriteSheet3D';
import TextField2D from '../../../src/display/textFields/textField2D/TextField2D';
import TextField3D from '../../../src/display/textFields/textField3D/TextField3D';
import GPU_FILTER_MODE from '../../../src/gpuConst/GPU_FILTER_MODE';
import BLEND_MODE from '../../../src/material/BLEND_MODE';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

function createMockContext(): any {
    let slotCounter = 0;
    const mockBuffer = {
        size: 1024,
        destroy: vi.fn(),
    };
    const mockDevice = {
        createBuffer: vi.fn(() => ({...mockBuffer, destroy: vi.fn()})),
        createSampler: vi.fn(() => ({})),
        createBindGroup: vi.fn(() => ({})),
        createShaderModule: vi.fn(() => ({})),
        queue: {
            writeBuffer: vi.fn(),
        },
    };
    const mockResourceManager = {
        registerManagementResource: vi.fn(),
        unregisterManagementResource: vi.fn(),
        createManagedBuffer: vi.fn(() => mockDevice.createBuffer()),
        cachedBufferState: {} as Record<string, any>,
        basicSampler: {gpuSampler: {}},
        emptyBitmapTextureView: {},
        GLOBAL_FRAGMENT_STRUCT_BUILT_IN: {members: {}},
        GLOBAL_FRAGMENT_STRUCT_PBR: {members: {}},
        managedVertexBufferState: {table: new Map()},
        managedIndexBufferState: {table: new Map()},
        managedUniformBufferState: {table: new Map()},
        managedBitmapTextureState: {table: new Map()},
        getPrimitive: vi.fn(() => undefined),
        setPrimitive: vi.fn(),
        getCachedBufferState: vi.fn(() => undefined),
        setCachedBufferState: vi.fn(),
        getGPUBindGroupLayout: vi.fn(() => ({})),
        getGPUShaderModule: vi.fn(() => ({})),
        createGPUShaderModule: vi.fn(() => ({})),
        createSampler: vi.fn(() => ({})),
        wgslParser: {
            parse: vi.fn(() => ({
                uniforms: {
                    vertexUniforms: {arrayBufferByteLength: 64, members: {}},
                    fragmentUniforms: {arrayBufferByteLength: 64, members: {}},
                    uniforms: {arrayBufferByteLength: 64, members: {}},
                },
                textures: {},
                samplers: {},
                conditionalBlocks: [],
                shaderSourceVariant: {
                    getUnionTextures: () => ({}),
                    getUnionSamplers: () => ({}),
                    getVariantTextures: () => ({}),
                    getVariantSamplers: () => ({}),
                    getVariant: () => '',
                },
            })),
        },
    };
    const mockCtx: any = {
        gpuDevice: mockDevice,
        resourceManager: mockResourceManager,
        globalVertexSSBO: {
            allocateSlot: () => slotCounter++,
            releaseSlot: vi.fn(),
        },
        globalFragmentSSBO_BuiltIn: {
            structInfo: {members: {}},
            allocateSlot: () => ({index: slotCounter++, dataView: new DataView(new ArrayBuffer(256))}),
            releaseSlot: vi.fn(),
            markSlotDirty: vi.fn(),
        },
        globalFragmentSSBO_PBR: {
            structInfo: {members: {}},
            allocateSlot: () => ({index: slotCounter++, dataView: new DataView(new ArrayBuffer(256))}),
            releaseSlot: vi.fn(),
            markSlotDirty: vi.fn(),
        },
        commandEncoderManager: {
            addDeferredDestroy: vi.fn(),
        },
        drawBufferManager: {
            allocateDrawCommand: () => ({index: slotCounter++}),
            freeDrawCommand: vi.fn(),
        },
    };
    Object.defineProperty(mockCtx, 'constructor', {value: {name: 'RedGPUContext'}});
    return mockCtx;
}

function createMockMaterial(): any {
    return {
        name: 'SharedMaterial',
        transparent: false,
        blendColorState: {operation: 'add', srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha'},
        blendAlphaState: {operation: 'add', srcFactor: 'one', dstFactor: 'one-minus-src-alpha'},
    };
}

function createMockSpriteSheetInfo(): any {
    return {
        texture: {
            name: 'MockSheetTexture',
            __addDirtyPipelineListener: vi.fn(),
            __removeDirtyPipelineListener: vi.fn(),
        },
        frameRate: 30,
        segmentW: 5,
        segmentH: 3,
        startIndex: 0,
        endIndex: 14,
        loop: true,
    };
}

function installDomStubs() {
    const createMockElement = () => {
        const innerDiv = {style: {} as Record<string, any>, innerHTML: ''};
        const el: any = {
            style: {} as Record<string, any>,
            innerHTML: '',
            parentNode: null,
            querySelector: vi.fn(() => innerDiv),
            removeChild: vi.fn(),
            appendChild: vi.fn((child: any) => {
                child.parentNode = el;
                return child;
            }),
            setAttribute: vi.fn(),
        };
        return el;
    };
    const mockBody = createMockElement();
    (globalThis as any).document = {
        body: mockBody,
        createElement: vi.fn(() => createMockElement()),
        createElementNS: vi.fn(() => createMockElement()),
    };
    (globalThis as any).OffscreenCanvas = class {
        width: number;
        height: number;

        constructor(w: number, h: number) {
            this.width = w;
            this.height = h;
        }

        getContext() {
            return {clearRect: vi.fn(), drawImage: vi.fn()};
        }

        convertToBlob() {
            return Promise.resolve(new Blob());
        }
    };
    (globalThis as any).Image = class {
        onload: (() => void) | null = null;
        src: string = '';
        style: Record<string, any> = {};
    };
    (globalThis as any).window = {devicePixelRatio: 1};
    (globalThis as any).GPUBufferUsage = {
        VERTEX: 0x0020,
        INDEX: 0x0010,
        UNIFORM: 0x0040,
        COPY_DST: 0x0008,
        COPY_SRC: 0x0004,
        STORAGE: 0x0080,
    };
    (globalThis as any).GPUColorWrite = {
        RED: 0x1,
        GREEN: 0x2,
        BLUE: 0x4,
        ALPHA: 0x8,
        ALL: 0xF,
    };
    (globalThis as any).GPUShaderStage = {
        VERTEX: 0x1,
        FRAGMENT: 0x2,
        COMPUTE: 0x4,
    };
    Object.defineProperty(globalThis, 'navigator', {
        value: {
            gpu: {
                getPreferredCanvasFormat: () => 'bgra8unorm',
            },
        },
        configurable: true,
    });
}

describe('Phase 2-4 Stage 2: Subclass copy()/clone() (8 display classes)', () => {
    const originalDocument = (globalThis as any).document;
    const originalOffscreenCanvas = (globalThis as any).OffscreenCanvas;
    const originalImage = (globalThis as any).Image;
    const originalWindow = (globalThis as any).window;
    const originalGPUBufferUsage = (globalThis as any).GPUBufferUsage;
    const originalGPUColorWrite = (globalThis as any).GPUColorWrite;
    const originalGPUShaderStage = (globalThis as any).GPUShaderStage;
    const originalNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

    beforeEach(() => {
        installDomStubs();
    });

    afterEach(() => {
        (globalThis as any).document = originalDocument;
        (globalThis as any).OffscreenCanvas = originalOffscreenCanvas;
        (globalThis as any).Image = originalImage;
        (globalThis as any).window = originalWindow;
        (globalThis as any).GPUBufferUsage = originalGPUBufferUsage;
        (globalThis as any).GPUColorWrite = originalGPUColorWrite;
        (globalThis as any).GPUShaderStage = originalGPUShaderStage;
        if (originalNavigatorDesc) {
            Object.defineProperty(globalThis, 'navigator', originalNavigatorDesc);
        }
    });

    it('clones Sprite3D with billboard, size mode, transform, and shared material/geometry', () => {
        const ctx = createMockContext();
        const mat = createMockMaterial();
        const sharedGeo: any = {name: 'SharedPlane'};
        const sprite = new Sprite3D(ctx, mat, sharedGeo);
        sprite.name = 'Sprite3D_A';
        sprite.setPosition(1, 2, 3);
        sprite.useBillboard = false;
        sprite.worldSize = 3.5;
        sprite.usePixelSize = true;
        sprite.pixelSize = 128;

        const cloned = sprite.clone();
        expect(cloned).toBeInstanceOf(Sprite3D);
        expect(cloned).not.toBe(sprite);
        expect(cloned.material).toBe(mat);
        expect(cloned.geometry).toBe(sharedGeo);
        expect([cloned.x, cloned.y, cloned.z]).toEqual([1, 2, 3]);
        expect(cloned.useBillboard).toBe(false);
        expect(cloned.worldSize).toBe(3.5);
        expect(cloned.usePixelSize).toBe(true);
        expect(cloned.pixelSize).toBe(128);

        sprite.pixelSize = 64;
        expect(cloned.pixelSize).toBe(128);
    });

    it('clones Sprite2D with size, rotation, blendMode, and shared material', () => {
        const ctx = createMockContext();
        const mat = createMockMaterial();
        const sprite = new Sprite2D(ctx, mat);
        sprite.name = 'Sprite2D_A';
        sprite.setPosition(100, 200);
        sprite.setSize(256, 128);
        sprite.setRotation(33);
        sprite.blendMode = BLEND_MODE.SCREEN;

        const cloned = sprite.clone();
        expect(cloned).toBeInstanceOf(Sprite2D);
        expect(cloned).not.toBe(sprite);
        expect(cloned.material).toBe(mat);
        expect([cloned.x, cloned.y]).toEqual([100, 200]);
        expect(cloned.width).toBe(256);
        expect(cloned.height).toBe(128);
        expect(cloned.rotation).toBe(33);
        expect(cloned.rotationZ).toBe(33);
        expect(cloned.blendMode).toBe('SCREEN');

        sprite.setSize(10, 20);
        expect(cloned.width).toBe(256);
        expect(cloned.height).toBe(128);
    });

    it('clones SpriteSheet3D preserving spriteSheetInfo, playback state (pause/stop), and billboard settings', () => {
        const ctx = createMockContext();
        const info = createMockSpriteSheetInfo();
        const sheet = new SpriteSheet3D(ctx, info);
        sheet.loop = false;
        sheet.frameRate = 12;
        sheet.segmentW = 8;
        sheet.segmentH = 4;
        sheet.startIndex = 2;
        sheet.endIndex = 25;
        sheet.currentIndex = 18;
        sheet.pause();
        sheet.useBillboard = false;
        sheet.worldSize = 4;
        sheet.usePixelSize = true;
        sheet.pixelSize = 96;

        const pausedClone = sheet.clone();
        expect(pausedClone).toBeInstanceOf(SpriteSheet3D);
        expect(pausedClone.spriteSheetInfo).toBe(info);
        expect(pausedClone.loop).toBe(false);
        expect(pausedClone.frameRate).toBe(12);
        expect(pausedClone.segmentW).toBe(8);
        expect(pausedClone.segmentH).toBe(4);
        expect(pausedClone.startIndex).toBe(2);
        expect(pausedClone.endIndex).toBe(25);
        expect(pausedClone.currentIndex).toBe(18);
        expect(pausedClone.state).toBe('pause');
        expect(pausedClone.useBillboard).toBe(false);
        expect(pausedClone.worldSize).toBe(4);
        expect(pausedClone.usePixelSize).toBe(true);
        expect(pausedClone.pixelSize).toBe(96);

        sheet.stop();
        const stoppedClone = sheet.clone();
        expect(stoppedClone.state).toBe('stop');
        expect(stoppedClone.currentIndex).toBe(2);
    });

    it('clones SpriteSheet2D preserving spriteSheetInfo, 2D rotation/blendMode, and playback state', () => {
        const ctx = createMockContext();
        const info = createMockSpriteSheetInfo();
        const sheet = new SpriteSheet2D(ctx, info);
        sheet.setPosition(50, 75);
        sheet.setRotation(90);
        sheet.blendMode = BLEND_MODE.MULTIPLY;
        sheet.startIndex = 1;
        sheet.endIndex = 8;
        sheet.pause();

        const cloned = sheet.clone();
        expect(cloned).toBeInstanceOf(SpriteSheet2D);
        expect(cloned.spriteSheetInfo).toBe(info);
        expect([cloned.x, cloned.y]).toEqual([50, 75]);
        expect(cloned.rotation).toBe(90);
        expect(cloned.blendMode).toBe('MULTIPLY');
        expect(cloned.state).toBe('pause');
        expect(cloned.startIndex).toBe(1);
        expect(cloned.endIndex).toBe(8);
    });

    it('clones TextField3D with all BASE_STYLES, text, and billboard settings', () => {
        const ctx = createMockContext();
        const tf = new TextField3D(ctx, 'Hello RedGPU');
        tf.fontSize = 48;
        tf.color = '#ff3366';
        tf.background = '#111111';
        tf.padding = 12;
        tf.fontWeight = 'bold';
        tf.letterSpacing = 2;
        tf.useBillboard = false;
        tf.worldSize = 2.5;
        tf.usePixelSize = true;

        const cloned = tf.clone();
        expect(cloned).toBeInstanceOf(TextField3D);
        expect(cloned).not.toBe(tf);
        expect(cloned.text).toBe('Hello RedGPU');
        expect(cloned.fontSize).toBe(48);
        expect(cloned.color).toBe('#ff3366');
        expect(cloned.background).toBe('#111111');
        expect(cloned.padding).toBe(12);
        expect(cloned.fontWeight).toBe('bold');
        expect(cloned.letterSpacing).toBe(2);
        expect(cloned.useBillboard).toBe(false);
        expect(cloned.worldSize).toBe(2.5);
        expect(cloned.usePixelSize).toBe(true);

        tf.text = 'Changed';
        tf.fontSize = 16;
        expect(cloned.text).toBe('Hello RedGPU');
        expect(cloned.fontSize).toBe(48);
    });

    it('clones TextField2D with styles, text, useSmoothing, rotation, and blendMode', () => {
        const ctx = createMockContext();
        const tf = new TextField2D(ctx, false);
        tf.text = 'HUD Score';
        tf.fontSize = 32;
        tf.color = '#00ffcc';
        tf.setRotation(15);
        tf.blendMode = BLEND_MODE.LINEAR_DODGE;

        const cloned = tf.clone();
        expect(cloned).toBeInstanceOf(TextField2D);
        expect(cloned.text).toBe('HUD Score');
        expect(cloned.fontSize).toBe(32);
        expect(cloned.color).toBe('#00ffcc');
        expect(cloned.useSmoothing).toBe(false);
        expect(cloned.material.diffuseTextureSampler.minFilter).toBe(GPU_FILTER_MODE.NEAREST);
        expect(cloned.rotation).toBe(15);
        expect(cloned.blendMode).toBe('LINEAR_DODGE');
    });

    it('clones Line3D with independent deep-copied points, curve params, and interleaveData', () => {
        const ctx = createMockContext();
        const line = new Line3D(ctx, LINE_TYPE.CATMULL_ROM, '#ff8800');
        line.tension = 0.5;
        line.tolerance = 0.05;
        line.distance = 0.02;
        line.addPoint(0, 0, 0, '#ff0000', 1);
        line.addPoint(5, 10, 0, '#00ff00', 0.8);
        line.addPoint(10, 0, 5, '#0000ff', 0.5);

        const cloned = line.clone();
        expect(cloned).toBeInstanceOf(Line3D);
        expect(cloned).not.toBe(line);
        expect(cloned.type).toBe(LINE_TYPE.CATMULL_ROM);
        expect(cloned.baseColor).toBe('#ff8800');
        expect(cloned.tension).toBe(0.5);
        expect(cloned.tolerance).toBe(0.05);
        expect(cloned.distance).toBe(0.02);
        expect(cloned.numPoints).toBe(3);
        expect(cloned.originalPoints[1]).not.toBe(line.originalPoints[1]);
        expect(cloned.originalPoints[1].linePoint.position).toEqual([5, 10, 0]);
        expect(cloned.originalPoints[1].linePoint.colorRGBA).toEqual(line.originalPoints[1].linePoint.colorRGBA);
        expect(cloned.interleaveData.length).toBe(line.interleaveData.length);

        line.addPoint(20, 20, 20);
        expect(cloned.numPoints).toBe(3);
    });

    it('clones Line2D preserving type, baseColor, 2D points, and depthStencilState', () => {
        const ctx = createMockContext();
        const line2d = new Line2D(ctx, LINE_TYPE.LINEAR, '#00aaff');
        line2d.addPoint(10, 20, '#ffffff', 1);
        line2d.addPoint(100, 200, '#ff00ff', 0.75);

        const cloned = line2d.clone();
        expect(cloned).toBeInstanceOf(Line2D);
        expect(cloned).not.toBe(line2d);
        expect(cloned.type).toBe(LINE_TYPE.LINEAR);
        expect(cloned.baseColor).toBe('#00aaff');
        expect(cloned.numPoints).toBe(2);
        expect(cloned.depthStencilState.depthWriteEnabled).toBe(false);
        expect(cloned.originalPoints[0].linePoint.position).toEqual([10, 20, 0]);
        expect(cloned.originalPoints[1].linePoint.position).toEqual([100, 200, 0]);
    });
});
