import type {Context, Display} from "redgpu";

export interface ExampleHelperGuiConfig {
    gui?: (pane: any) => void;
    redGPUContext?: boolean;
    skybox?: boolean;
    ibl?: boolean;
    view?: Display.View3D | Display.View2D;
    RedGPU?: typeof import("redgpu");

    [key: string]: unknown;
}

declare class RedGPUExampleHelper {
    static loadingProgressInfoHandler: (info: unknown) => void;

    constructor(
        redGPUContext: Context.RedGPUContext,
        guiConfig?: ExampleHelperGuiConfig | ((pane: any) => void)
    );

    static setShowCompareLabel(value: boolean): void;

    static fitMeshToScreenCenter(mesh: unknown, view: Display.View3D): void;

    setShowCompareLabel(value: boolean): void;

    updateGui(gui: (pane: any) => void): void;

    destroy(destroyContext?: boolean): void;
}

export default RedGPUExampleHelper;
