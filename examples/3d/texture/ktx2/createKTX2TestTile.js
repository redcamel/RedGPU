import * as RedGPU from 'redgpu';

/**
 * [KO] 현재 GPU 디바이스 지원 압축 포맷 피처 및 트랜스코드 타겟 현황을 표시합니다.
 * [EN] Displays supported GPU compression format features and active transcode target on the HUD.
 * @param {RedGPU.RedGPUContext} redGPUContext
 */
export function createKTX2DeviceInfoHUD(redGPUContext) {
    if (document.getElementById('ktx2-device-info-hud')) return;

    const device = redGPUContext.gpuDevice;
    const hasBC = device.features.has('texture-compression-bc');
    const hasASTC = device.features.has('texture-compression-astc');
    const hasETC2 = device.features.has('texture-compression-etc2');

    let activeTranscodeTarget = 'RGBA8 Uncompressed';
    if (hasASTC) activeTranscodeTarget = 'ASTC (4x4 LDR / HDR)';
    else if (hasBC) activeTranscodeTarget = 'BC1 / BC3 / BC7 / BC6H';
    else if (hasETC2) activeTranscodeTarget = 'ETC2 / EAC';

    if (!document.getElementById('ktx2-hud-responsive-style')) {
        const styleEl = document.createElement('style');
        styleEl.id = 'ktx2-hud-responsive-style';
        styleEl.textContent = `
            @media (max-width: 768px) {
                #ktx2-device-info-hud {
                    max-width: calc(100vw - 44px) !important;
                    padding: 5px 9px !important;
                    font-size: 10px !important;
                }
                #ktx2-device-info-hud .badge-item {
                    font-size: 9px !important;
                    padding: 1px 5px !important;
                }
            }
        `;
        document.head.appendChild(styleEl);
    }

    const container = document.createElement('div');
    container.id = 'ktx2-device-info-hud';
    container.style.cssText = `
        position: fixed;
        bottom: 126px;
        left: 20px;
        z-index: 20000;
        background-color: rgba(248, 250, 252, 0.96);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(0, 0, 0, 0.16);
        border-radius: 5px;
        padding: 5px 12px;
        color: #0f172a;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 10.5px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.22);
        width: fit-content;
        max-width: calc(100vw - 20px);
        box-sizing: border-box;
        pointer-events: auto;
        user-select: none;
        white-space: nowrap;
    `;

    const badge = (label, active, color, bgColor) => `
        <span class="badge-item" style="
            display: inline-flex;
            align-items: center;
            gap: 2px;
            padding: 1.5px 6px;
            border-radius: 3px;
            font-size: 9.5px;
            font-weight: 700;
            background: ${active ? bgColor : 'rgba(0,0,0,0.04)'};
            color: ${active ? color : '#94a3b8'};
            border: 1px solid ${active ? color + '66' : 'rgba(0,0,0,0.08)'};
            white-space: nowrap;
        ">
            ${active ? '✓' : '✗'} ${label}
        </span>
    `;

    container.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: nowrap; white-space: nowrap; width: 100%;">
            <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
                ${badge('BC', hasBC, '#15803d', 'rgba(22, 163, 74, 0.12)')}
                ${badge('ASTC', hasASTC, '#7e22ce', 'rgba(168, 85, 247, 0.12)')}
                ${badge('ETC2', hasETC2, '#c2410c', 'rgba(234, 88, 12, 0.12)')}
            </div>
            <div style="width: 1px; height: 13px; background: rgba(0,0,0,0.15); flex-shrink: 0;"></div>
            <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
                <span style="font-size: 9.5px; color: #475569; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px;">Target:</span>
                <span style="font-size: 10.5px; font-weight: 800; color: #0369a1; white-space: nowrap;">${activeTranscodeTarget}</span>
            </div>
        </div>
    `;

    document.body.appendChild(container);

    const findDescriptionContainer = () => {
        const toggleBtn = document.querySelector('button[title="Switch to English"], button[title="한국어로 전환"]');
        if (!toggleBtn) return null;
        let el = toggleBtn.parentElement;
        while (el && el !== document.body) {
            if (getComputedStyle(el).position === 'fixed') return el;
            el = el.parentElement;
        }
        return null;
    };

    let observedDesc = null;
    const descResizeObserver = new ResizeObserver(() => syncHudPosition());

    const syncHudPosition = () => {
        const descEl = findDescriptionContainer();
        if (descEl) {
            if (observedDesc !== descEl) {
                if (observedDesc) descResizeObserver.unobserve(observedDesc);
                observedDesc = descEl;
                descResizeObserver.observe(descEl);
            }
            const rect = descEl.getBoundingClientRect();
            if (rect.height > 0) {
                container.style.top = 'auto';
                container.style.bottom = `${Math.max(16, Math.round(window.innerHeight - rect.top + 12))}px`;
                container.style.left = `${Math.round(rect.left)}px`;
                container.style.transform = 'none';
                return;
            }
        }
        const isNarrow = window.innerWidth <= 768;
        container.style.top = 'auto';
        container.style.bottom = isNarrow ? '204px' : '126px';
        container.style.left = isNarrow ? '22px' : '20px';
        container.style.transform = 'none';
    };

    const bodyObserver = new MutationObserver(() => {
        if (!observedDesc || !observedDesc.isConnected) syncHudPosition();
    });
    bodyObserver.observe(document.body, {childList: true, subtree: true});
    window.addEventListener('resize', syncHudPosition);
    requestAnimationFrame(syncHudPosition);
}

/**
 * [KO] KTX2 테스트 텍스처 타일 및 라벨을 생성합니다.
 * [EN] Creates a KTX2 test texture tile and its status label.
 * @param {RedGPU.RedGPUContext} redGPUContext
 * @param {RedGPU.Display.Scene} scene
 * @param {RedGPU.Primitive.Plane} geometry
 * @param {RedGPU.Resource.Sampler} linearSampler
 * @param {{path: string}} item
 * @param {number} posX
 * @param {number} posY
 */
export function createKTX2TestTile(redGPUContext, scene, geometry, linearSampler, item, posX = 0, posY = 0) {
    createKTX2DeviceInfoHUD(redGPUContext);

    const fileName = item.path.split('/').pop();
    const tileGroup = new RedGPU.Display.Group3D(redGPUContext);
    tileGroup.setPosition(posX, posY, 0);
    scene.addChild(tileGroup);

    const labelField = new RedGPU.Display.TextField3D(redGPUContext);
    labelField.useBillboard = true;
    labelField.worldSize = 2.2;
    labelField.fontSize = 64;
    labelField.color = '#ffffff';
    labelField.padding = 28;
    labelField.background = 'rgba(0,0,0,0.88)';
    labelField.border = '3px solid rgba(255,255,255,0.3)';
    labelField.borderRadius = 16;
    labelField.setPosition(0, -3.1, 0.1);
    labelField.text = `<div style="text-align:center; padding: 6px 12px; line-height: 1.35;"><b style="font-size:46px; color:#ffffff;">${fileName}</b><br/><span style="color:#ffc107; font-size:38px; display:inline-block; margin-top:8px;">⏳ Loading...</span></div>`;
    tileGroup.addChild(labelField);

    let mesh;

    const handleSuccess = (tex) => {
        const gpuTex = tex ? tex.gpuTexture : null;
        const fmt = gpuTex ? gpuTex.format : 'unknown';
        const w = gpuTex ? gpuTex.width : 0;
        const h = gpuTex ? gpuTex.height : 0;
        const isFallback = gpuTex && gpuTex.label && gpuTex.label.includes('fallback');
        const vkFormat = gpuTex && gpuTex.ktxInfo ? gpuTex.ktxInfo.vkFormat : 'N/A';

        const isLegacy1stGen = !!(gpuTex && gpuTex.ktxInfo && gpuTex.ktxInfo.isLegacy);
        const legacyReason = (gpuTex && gpuTex.ktxInfo && gpuTex.ktxInfo.legacyReason) ? gpuTex.ktxInfo.legacyReason : '';

        if (w > 0 && h > 0 && mesh) {
            mesh.scaleX = w / h;
            mesh.scaleY = 1.0;
        }

        if (isFallback) {
            labelField.background = 'rgba(24,12,0,0.94)';
            labelField.border = '3px solid rgba(255,152,0,0.85)';
            labelField.text = `<div style="text-align:center; padding: 6px 10px; line-height: 1.35;">
                <b style="font-size:44px; color:#ffffff; display:block; margin-bottom:8px;">${fileName}</b>
                <div style="margin-top:6px; margin-bottom:4px;">
                    <span style="color:#ffeb3b; font-size:40px; font-weight:900; background:rgba(255,152,0,0.3); padding:4px 12px; border-radius:8px; border:1px solid rgba(255,235,59,0.4);">vkFormat: ${vkFormat}</span>
                    <span style="color:#ff9800; font-size:40px; font-weight:bold; margin-left:6px;">⚠️ ${fmt} (Fallback)</span>
                </div>
            </div>`;
        } else {
            labelField.background = 'rgba(0,24,10,0.94)';
            labelField.border = '3px solid rgba(76,175,80,0.85)';
            labelField.text = `<div style="text-align:center; padding: 6px 10px; line-height: 1.35;">
                <b style="font-size:44px; color:#ffffff; display:block; margin-bottom:8px;">${fileName}</b>
                <div style="margin-top:6px; margin-bottom:4px;">
                    <span style="color:#ffeb3b; font-size:40px; font-weight:900; background:rgba(76,175,80,0.3); padding:4px 12px; border-radius:8px; border:1px solid rgba(255,235,59,0.4);">vkFormat: ${vkFormat}</span>
                    <span style="color:#69f0ae; font-size:40px; font-weight:bold; margin-left:6px;"> ${fmt}</span>
                </div>
            </div>`;
        }

        if (isLegacy1stGen && legacyReason) {
            const legacyReasonField = new RedGPU.Display.TextField3D(redGPUContext);
            legacyReasonField.useBillboard = true;
            legacyReasonField.worldSize = 1.2;
            legacyReasonField.fontSize = 48;
            legacyReasonField.color = '#ffab91';
            legacyReasonField.padding = 16;
            legacyReasonField.background = 'rgba(40, 10, 5, 0.92)';
            legacyReasonField.border = '2px solid rgba(255,87,34,0.7)';
            legacyReasonField.borderRadius = 12;
            legacyReasonField.setPosition(0, -5.3, 0.15);
            legacyReasonField.text = `<div style="text-align:center; padding: 4px 8px; line-height: 1.4;">
                <span style="color:#ffd54f; font-size:34px; line-height: 1.5;">${legacyReason}</span>
            </div>`;
            tileGroup.addChild(legacyReasonField);
        }
    };

    const handleError = (err) => {
        console.error(`[KTX2 Test] Load failed for ${fileName}:`, err);
        labelField.background = 'rgba(35,0,0,0.94)';
        labelField.border = '3px solid rgba(244,67,54,0.85)';
        labelField.text = `<div style="text-align:center; padding: 6px 10px; line-height: 1.35;">
            <b style="font-size:46px; color:#ffffff; display:block; margin-bottom:6px;">${fileName}</b>
            <div style="color:#ff5252; font-size:40px; font-weight:bold; margin-top:8px;">❌ LOAD FAILED</div>
            <div style="color:#ff8a80; font-size:28px; margin-top:4px;">${err?.message || 'Error'}</div>
        </div>`;
    };

    const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, item.path, {
        onLoad: handleSuccess,
        onError: handleError
    });
    const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);
    material.diffuseTextureSampler = linearSampler;

    mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
    mesh.setPosition(0, 0, 0);
    mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
    tileGroup.addChild(mesh);

    return tileGroup;
}

/**
 * [KO] 화면 종횡비와 카메라 FOV에 맞춰 타일들이 한 화면에 가장 크게 채워지는 최적 그리드 배열과 거리를 계산합니다.
 * [EN] Computes the optimal grid layout and camera distance so tiles fill the viewport as large as possible for any aspect ratio.
 * @param {RedGPU.Display.View3D} view
 * @param {RedGPU.Camera.OrbitController} controller
 * @param {RedGPU.Display.Group3D[]} tiles
 * @param {{spacingX?: number, spacingY?: number, tileW?: number, tileTop?: number, tileBottom?: number, margin?: number}} [options]
 */
export function layoutKTX2Grid(view, controller, tiles, options = {}) {
    const {
        spacingX = 8.8,
        spacingY = 8.2,
        tileW = 8.2,
        tileTop = 1.5,
        tileBottom = 4.6,
        margin = 1.12,
    } = options;

    const tileH = tileTop + tileBottom;
    const centerOffsetY = (tileTop - tileBottom) * 0.5;

    const applyLayout = () => {
        const n = tiles.length;
        if (n === 0) return;

        const width = view.pixelRectObject?.width || window.innerWidth || 1280;
        const height = view.pixelRectObject?.height || window.innerHeight || 720;
        const cssH = Math.max(1, window.innerHeight || height);
        const isNarrow = window.innerWidth <= 768;
        const topSafePx = isNarrow ? 70 : 0;
        const bottomSafePx = isNarrow ? 275 : 0;
        const usableHFrac = isNarrow ? Math.max(0.45, (cssH - topSafePx - bottomSafePx) / cssH) : 1;
        const aspect = Math.max(0.35, width / Math.max(1, height));
        const fovDeg = view.rawCamera?.fieldOfView || 60;
        const tanHalfFov = Math.tan((fovDeg * 0.5) * Math.PI / 180);

        let bestCols = 1;
        let bestDist = Infinity;

        for (let cols = 1; cols <= n; cols++) {
            const rows = Math.ceil(n / cols);
            const gridW = (cols - 1) * spacingX + tileW;
            const gridH = (rows - 1) * spacingY + tileH;
            const distY = (gridH * 0.5) / (tanHalfFov * usableHFrac);
            const distX = (gridW * 0.5) / (tanHalfFov * aspect);
            const dist = Math.max(distX, distY) * margin;
            if (dist < bestDist) {
                bestDist = dist;
                bestCols = cols;
            }
        }

        const totalRows = Math.ceil(n / bestCols);
        for (let i = 0; i < n; i++) {
            const row = Math.floor(i / bestCols);
            const col = i % bestCols;
            const itemsInThisRow = Math.min(bestCols, n - row * bestCols);
            const posX = (col - (itemsInThisRow - 1) * 0.5) * spacingX;
            const posY = ((totalRows - 1) * 0.5 - row) * spacingY;
            tiles[i].setPosition(posX, posY, 0);
        }

        const visibleH = 2 * bestDist * tanHalfFov;
        const safeShiftFrac = isNarrow ? ((bottomSafePx - topSafePx) * 0.5) / cssH : 0;

        controller.centerX = 0;
        controller.centerY = centerOffsetY - visibleH * safeShiftFrac;
        controller.centerZ = 0;
        controller.distance = bestDist;
    };

    applyLayout();
    view.onResize = applyLayout;
    return applyLayout;
}
