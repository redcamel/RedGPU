import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] IBL Prefilter Texture Size 비교 예제
 * [EN] IBL Prefilter Texture Size Comparison example
 *
 * [KO] 동일 환경맵(environmentSize 1024)에서 IBL prefilterSize(기본 512 vs 사용자 지정)에 따른 PBR 금속 반사 품질 차이를 순수 IBL 환경에서 비교 시연합니다.
 * [EN] Compares PBR metallic reflection quality by IBL prefilterSize (default 512 vs custom) under identical 1024 environment maps in a pure IBL setup.
 */

const HDR_URL = '../../../../assets/hdr/2k/the_sky_is_on_fire_2k.hdr';

const container = document.createElement('div');
container.style.cssText = 'position:relative;width:100%;height:100%;overflow:hidden;';
document.body.appendChild(container);

const canvas = document.createElement('canvas');
container.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 4.6;
        controller.tilt = -8;
        controller.pan = 0;
        controller.centerY = -0.18;
        controller.speedDistance = 0.15;

        const sceneNormal = new RedGPU.Display.Scene();
        const sceneCustom = new RedGPU.Display.Scene();

        const state = {
            prefilterSize: 16,
            luminance: 25000,
        };

        const iblCache = new Map();
        const getOrCreateIBL = (prefilterSize) => {
            if (!iblCache.has(prefilterSize)) {
                const ibl = new RedGPU.Resource.IBL(
                    redGPUContext,
                    HDR_URL,
                    state.luminance,
                    1024,
                    prefilterSize
                );
                iblCache.set(prefilterSize, ibl);
            }
            const ibl = iblCache.get(prefilterSize);
            ibl.luminance = state.luminance;
            return ibl;
        };

        const iblNormal = getOrCreateIBL(512);
        const iblCustom = getOrCreateIBL(state.prefilterSize);

        // [KO] 좌측 뷰: 기본 prefilterSize 512 (순수 IBL 비교를 위해 직접광 미사용)
        // [EN] Left view: default prefilterSize 512 (pure IBL without direct lights)
        const viewNormal = new RedGPU.Display.View3D(redGPUContext, sceneNormal, controller);
        viewNormal.ibl = iblNormal;
        viewNormal.skybox = new RedGPU.Display.SkyBox(redGPUContext, iblNormal.environmentTexture);
        redGPUContext.addView(viewNormal);

        // [KO] 우측 뷰: 비교용 prefilterSize (기본 16, 패널에서 실시간 변경 가능)
        // [EN] Right view: custom prefilterSize (default 16, switchable live via panel)
        const viewCustom = new RedGPU.Display.View3D(redGPUContext, sceneCustom, controller);
        viewCustom.ibl = iblCustom;
        viewCustom.skybox = new RedGPU.Display.SkyBox(redGPUContext, iblNormal.environmentTexture);
        redGPUContext.addView(viewCustom);

        const sharedAssets = createSharedCalibrationAssets(redGPUContext);
        const knotNormal = populateCalibrationScene(redGPUContext, sceneNormal, sharedAssets);
        const knotCustom = populateCalibrationScene(redGPUContext, sceneCustom, sharedAssets);

        const {
            labelNormal,
            labelCustom,
            divider,
            updateCustomLabel
        } = createCompareLabels(container, state.prefilterSize);

        const updateLayout = () => {
            const isPortrait = window.innerWidth < window.innerHeight;
            const panelAlignedTop = window.innerWidth <= 768 ? '82px' : '88px';
            if (isPortrait) {
                viewNormal.setSize('100%', '50%');
                viewNormal.setPosition(0, 0);
                viewCustom.setSize('100%', '50%');
                viewCustom.setPosition(0, '50%');

                labelNormal.style.left = '50%';
                labelNormal.style.right = 'auto';
                labelNormal.style.top = panelAlignedTop;
                labelNormal.style.transform = 'translateX(-50%)';

                labelCustom.style.left = '50%';
                labelCustom.style.right = 'auto';
                labelCustom.style.top = 'calc(50% + 14px)';
                labelCustom.style.transform = 'translateX(-50%)';

                divider.style.left = '0';
                divider.style.top = '50%';
                divider.style.width = '100%';
                divider.style.height = '1px';
            } else {
                viewNormal.setSize('50%', '100%');
                viewNormal.setPosition(0, 0);
                viewCustom.setSize('50%', '100%');
                viewCustom.setPosition('50%', 0);

                labelNormal.style.left = 'auto';
                labelNormal.style.right = 'calc(50% + 20px)';
                labelNormal.style.top = panelAlignedTop;
                labelNormal.style.transform = 'none';

                labelCustom.style.left = 'calc(50% + 20px)';
                labelCustom.style.right = 'auto';
                labelCustom.style.top = panelAlignedTop;
                labelCustom.style.transform = 'none';

                divider.style.left = '50%';
                divider.style.top = '0';
                divider.style.width = '1px';
                divider.style.height = '100%';
            }
        };
        updateLayout();
        window.addEventListener('resize', updateLayout);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const rotY = time * 0.015;
            const rotX = Math.sin(time * 0.0005) * 14;
            knotNormal.rotationY = rotY;
            knotNormal.rotationX = rotX;
            knotCustom.rotationY = rotY;
            knotCustom.rotationX = rotX;
        });

        renderTestPane(redGPUContext, state, (newSize) => {
            viewCustom.ibl = getOrCreateIBL(newSize);
            updateCustomLabel(newSize);
        }, (newLuminance) => {
            iblCache.forEach((ibl) => {
                ibl.luminance = newLuminance;
            });
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSharedCalibrationAssets = (redGPUContext) => {
    const knotGeometry = new RedGPU.Primitive.TorusKnot(redGPUContext, 0.54, 0.19, 160, 32, 2, 3);
    const sphereGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.36, 32, 32, 32);

    // [KO] Roughness 4단계(0.00 / 0.15 / 0.35 / 0.65): 저러프니스 차이에서 고러프니스 수렴까지 한눈에 비교
    // [EN] 4 roughness steps (0.00 / 0.15 / 0.35 / 0.65): shows sharp low-roughness gap through high-roughness convergence
    const roughnessSteps = [0.0, 0.15, 0.35, 0.65];
    const chromeMaterials = roughnessSteps.map((roughness) => {
        const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
        mat.baseColorFactor = [0.95, 0.96, 0.98, 1.0];
        mat.metallicFactor = 1.0;
        mat.roughnessFactor = roughness;
        return mat;
    });

    return {knotGeometry, sphereGeometry, chromeMaterials};
};

const populateCalibrationScene = (redGPUContext, scene, {knotGeometry, sphereGeometry, chromeMaterials}) => {
    const knot = new RedGPU.Display.Mesh(redGPUContext, knotGeometry, chromeMaterials[0]);
    knot.setPosition(0, 0.42, 0);
    scene.addChild(knot);

    const count = chromeMaterials.length;
    const spacing = 0.84;
    const startX = -((count - 1) * spacing) / 2;

    for (let i = 0; i < count; i++) {
        const sphere = new RedGPU.Display.Mesh(redGPUContext, sphereGeometry, chromeMaterials[i]);
        sphere.setPosition(startX + i * spacing, -0.96, 0.15);
        scene.addChild(sphere);
    }

    return knot;
};

const createCompareLabels = (parent, initialCustomSize) => {
    const baseStyle =
        'position:fixed;z-index:10;pointer-events:none;' +
        'font-family:Inter,system-ui,-apple-system,sans-serif;font-size:15px;letter-spacing:0.02em;' +
        'white-space:nowrap;text-shadow:0 2px 10px rgba(0,0,0,0.75);';

    const formatLabel = (size) =>
        `<span style="color:rgba(255,255,255,0.62);font-weight:500;">Prefilter</span> ` +
        `<span style="color:#ffffff;font-weight:700;">${size} × ${size}</span>`;

    const divider = document.createElement('div');
    divider.style.cssText = 'position:fixed;z-index:10;pointer-events:none;background:rgba(255,255,255,0.18);';
    parent.appendChild(divider);

    const labelNormal = document.createElement('div');
    labelNormal.style.cssText = baseStyle;
    labelNormal.innerHTML = formatLabel(512);
    parent.appendChild(labelNormal);

    const labelCustom = document.createElement('div');
    labelCustom.style.cssText = baseStyle;
    labelCustom.innerHTML = formatLabel(initialCustomSize);
    parent.appendChild(labelCustom);

    return {
        labelNormal,
        labelCustom,
        divider,
        updateCustomLabel: (size) => {
            labelCustom.innerHTML = formatLabel(size);
        }
    };
};

const renderTestPane = (redGPUContext, state, onSizeChange, onLuminanceChange) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'IBL Prefilter Comparison', expanded: true});
            folder.addBinding(state, 'prefilterSize', {
                options: {
                    '16 × 16': 16,
                    '32 × 32': 32,
                    '64 × 64': 64,
                    '128 × 128': 128,
                    '256 × 256': 256,
                    '512 × 512': 512,
                }
            }).on('change', (ev) => {
                onSizeChange(ev.value);
            });
            folder.addBinding(state, 'luminance', {min: 5000, max: 60000, step: 1000}).on('change', (ev) => {
                onLuminanceChange(ev.value);
            });
        }
    });
};
