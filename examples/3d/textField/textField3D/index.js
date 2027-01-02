import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] TextField3D 예제
 * [EN] TextField3D example
 *
 * [KO] 3D 공간에서 고해상도 HTML 텍스트를 표현하는 TextField3D의 스타일링과 빌보드·크기 모드를 시연합니다.
 * [EN] Demonstrates TextField3D for rendering high-resolution HTML text in 3D space with styling, billboard, and sizing modes.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 14.5;
        controller.tilt = -26;
        controller.centerY = 0.55;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.9;
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 중앙 히어로 TextField3D (무배경 대형 타이포그래피)
        // [EN] Center hero TextField3D (borderless hero typography)
        const mainTextField = new RedGPU.Display.TextField3D(redGPUContext);
        mainTextField.text =
            '<span style="font-size:0.46em;letter-spacing:2.5px;color:rgba(255,255,255,0.52)">3D TYPOGRAPHY</span><br/>' +
            '<b style="font-size:1.42em;letter-spacing:-0.4px">TextField3D</b><br/>' +
            '<span style="font-size:0.54em;color:rgba(255,255,255,0.68)">High-DPI HTML · Billboard</span>';
        mainTextField.fontFamily = 'sans-serif';
        mainTextField.fontSize = 24;
        mainTextField.color = '#ffffff';
        mainTextField.background = 'transparent';
        mainTextField.usePixelSize = true;
        mainTextField.worldSize = 2.0;
        mainTextField.y = 0.55;
        scene.addChild(mainTextField);

        // [KO] 주변 8개 프로스티드 글래스 필 배지를 원형으로 배치
        // [EN] Arrange 8 frosted glass pill badges in a circle
        const count = 8;
        const radius = 5.6;
        const textFields = [mainTextField];

        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + Math.PI / count;
            const instance = new RedGPU.Display.TextField3D(redGPUContext);
            instance.text = `<span style="color:rgba(255,255,255,0.45);margin-right:8px">0${i + 1}</span>Child ${i + 1}`;
            instance.fontFamily = 'sans-serif';
            instance.fontSize = 16;
            instance.color = 'rgba(255, 255, 255, 0.92)';
            instance.background = 'rgba(255, 255, 255, 0.08)';
            instance.border = '1px solid rgba(255, 255, 255, 0.18)';
            instance.borderRadius = '999px';
            instance.padding = '6px 14px';
            instance.usePixelSize = true;
            instance.worldSize = 0.85;
            instance.setPosition(Math.cos(angle) * radius, 0.55, Math.sin(angle) * radius);
            scene.addChild(instance);
            textFields.push(instance);
        }

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, mainTextField, textFields);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, mainTextField, textFields) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const updateAll = (key, value) => {
                for (let i = 0; i < textFields.length; i++) {
                    textFields[i][key] = value;
                }
            };

            const styleState = {
                padding: 6,
                borderRadius: 16,
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#ffffff',
            };

            const transformFolder = pane.addFolder({title: 'Transform & Billboard', expanded: true});
            transformFolder.addBinding(mainTextField, 'useBillboard').on('change', (evt) => {
                updateAll('useBillboard', evt.value);
            });
            transformFolder.addBinding(mainTextField, 'usePixelSize').on('change', (evt) => {
                updateAll('usePixelSize', evt.value);
                worldSizeBinding.disabled = evt.value;
            });
            const worldSizeBinding = transformFolder.addBinding(mainTextField, 'worldSize', {
                min: 0.3, max: 4.0, step: 0.1
            }).on('change', (evt) => {
                const ratio = evt.value / 2.0;
                mainTextField.worldSize = evt.value;
                for (let i = 1; i < textFields.length; i++) {
                    textFields[i].worldSize = Math.max(0.2, 0.85 * ratio);
                }
            });
            worldSizeBinding.disabled = mainTextField.usePixelSize;

            const styleFolder = pane.addFolder({title: 'Styles', expanded: true});
            styleFolder.addBinding(mainTextField, 'text');
            styleFolder.addBinding(mainTextField, 'fontSize', {
                min: 12, max: 64, step: 1
            }).on('change', (evt) => {
                const ratio = evt.value / 24;
                mainTextField.fontSize = evt.value;
                for (let i = 1; i < textFields.length; i++) {
                    textFields[i].fontSize = Math.max(10, Math.round(16 * ratio));
                }
            });
            styleFolder.addBinding(styleState, 'padding', {
                min: 0, max: 32, step: 1
            }).on('change', (evt) => {
                updateAll('padding', evt.value);
            });
            styleFolder.addBinding(styleState, 'borderRadius', {
                min: 0, max: 32, step: 1
            }).on('change', (evt) => {
                updateAll('borderRadius', `${evt.value}px`);
            });
            styleFolder.addBinding(styleState, 'background', {
                options: {
                    'Frosted Glass': 'rgba(255, 255, 255, 0.08)',
                    'Transparent': 'transparent',
                    'Dark Tint': 'rgba(10, 12, 20, 0.45)',
                    'Light Surface': 'rgba(255, 255, 255, 0.88)'
                }
            }).on('change', (evt) => {
                updateAll('background', evt.value);
            });
            styleFolder.addBinding(styleState, 'color', {
                options: {
                    '#ffffff': '#ffffff',
                    '#38bdf8': '#38bdf8',
                    '#4ade80': '#4ade80',
                    '#fbbf24': '#fbbf24',
                    '#ff5252': '#ff5252',
                    '#0f172a': '#0f172a'
                }
            }).on('change', (evt) => {
                updateAll('color', evt.value);
            });

            const typoFolder = pane.addFolder({title: 'Typography', expanded: false});
            const TYPO_OPTIONS = {
                fontFamily: ['sans-serif', 'Arial', 'Courier New', 'Georgia', 'Verdana'],
                fontWeight: ['normal', 'bold', 'bolder', 'lighter'],
                fontStyle: ['normal', 'italic', 'oblique'],
                textAlign: ['center', 'left', 'right', 'justify'],
                wordBreak: ['normal', 'break-all', 'keep-all', 'break-word'],
                verticalAlign: ['middle', 'baseline', 'top', 'bottom'],
                boxSizing: ['content-box', 'border-box'],
            };
            Object.keys(TYPO_OPTIONS).forEach((key) => {
                const opts = {};
                TYPO_OPTIONS[key].forEach((v) => {
                    opts[v] = v;
                });
                typoFolder.addBinding(mainTextField, key, {options: opts}).on('change', (evt) => {
                    updateAll(key, evt.value);
                });
            });
        }
    });
};
