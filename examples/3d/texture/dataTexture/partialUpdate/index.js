import * as RedGPU from "../../../../../dist/index.js";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js";

/**
 * [KO] DataTexture - Partial Update (마우스 브러시 부분 갱신) 예제
 * [EN] DataTexture - Partial Update (Interactive Brush Patch) Example
 *
 * [KO] CPU Float32Array 데이터에서 브러시가 닿은 사각형 영역만 updateData(patch, x, y, w, h)로 부분 업로드하여 GPU 전송 대역폭을 절감합니다.
 * [EN] Modifies only the brushed rectangular region in a CPU Float32Array and uploads that patch via updateData(patch, x, y, w, h) to save GPU transfer bandwidth.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 9.5;
        controller.tilt = -26;
        controller.pan = 12;

        const scene = new RedGPU.Display.Scene();
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -2, -1]));

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {
            brushSize: 32,
            autoPatch: true,
            clear: null,
        };

        // [KO] 전체 데이터 격자(Float32Array) 및 부분 패치 버퍼와 DataTexture 생성
        // [EN] Create full Float32Array field, partial patch buffer, and DataTexture
        const TEX_SIZE = 256;
        const thermalLut = createThermalLut();
        const field = new Float32Array(TEX_SIZE * TEX_SIZE);
        const fullPixels = new Uint8Array(TEX_SIZE * TEX_SIZE * 4);
        let patchPixels = new Uint8Array(state.brushSize * state.brushSize * 4);

        fillBaseGrid(field, fullPixels, TEX_SIZE);

        const dataTexture = new RedGPU.Resource.DataTexture(
            redGPUContext,
            fullPixels,
            TEX_SIZE,
            TEX_SIZE,
            {
                format: 'rgba8unorm',
                useMipmap: false,
                label: 'PartialUpdateDataTexture',
            }
        );

        const planeMat = new RedGPU.Material.BitmapMaterial(redGPUContext, dataTexture);
        planeMat.useDoubleSide = true;

        const plane = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Plane(redGPUContext, 6.4, 6.4),
            planeMat
        );
        scene.addChild(plane);

        // [KO] 브러시가 닿은 사각형 영역만 수정하고 updateData(patch, x, y, w, h)로 부분 업로드
        // [EN] Modify only the brushed rectangle and upload the sub-region via updateData(patch, x, y, w, h)
        let padUI = null;
        const applyBrushPatch = (u, v) => {
            const pw = state.brushSize;
            const needed = pw * pw * 4;
            if (patchPixels.byteLength !== needed) {
                patchPixels = new Uint8Array(needed);
            }

            const cx = Math.floor(u * (TEX_SIZE - 1));
            const cy = Math.floor(v * (TEX_SIZE - 1));
            const half = pw >> 1;
            const startX = Math.min(TEX_SIZE - pw, Math.max(0, cx - half));
            const startY = Math.min(TEX_SIZE - pw, Math.max(0, cy - half));
            const invR = 1 / Math.max(1, half);

            for (let py = 0; py < pw; py++) {
                const gy = startY + py;
                const dy = (gy - cy) * invR;
                for (let px = 0; px < pw; px++) {
                    const gx = startX + px;
                    const dx = (gx - cx) * invR;
                    const dist = Math.hypot(dx, dy);
                    const gIdx = gy * TEX_SIZE + gx;
                    if (dist < 1.0) {
                        const falloff = (1.0 - dist) * (1.0 - dist);
                        field[gIdx] = Math.min(1.0, field[gIdx] + falloff * 0.45);
                    }
                    const val = field[gIdx];
                    const pOff = (py * pw + px) * 4;
                    const gOff = gIdx * 4;
                    if (val > 0.01) {
                        const lutIdx = Math.min(255, (val * 255) | 0) * 3;
                        fullPixels[gOff] = thermalLut[lutIdx];
                        fullPixels[gOff + 1] = thermalLut[lutIdx + 1];
                        fullPixels[gOff + 2] = thermalLut[lutIdx + 2];
                        fullPixels[gOff + 3] = 255;
                    }
                    patchPixels[pOff] = fullPixels[gOff];
                    patchPixels[pOff + 1] = fullPixels[gOff + 1];
                    patchPixels[pOff + 2] = fullPixels[gOff + 2];
                    patchPixels[pOff + 3] = 255;
                }
            }

            dataTexture.updateData(patchPixels, startX, startY, pw, pw);
            if (padUI) {
                padUI.showPatchRect(startX, startY, pw, pw, TEX_SIZE);
                padUI.updateStats(TEX_SIZE, pw, 'updateData');
            }
        };

        padUI = createBrushPadUI(applyBrushPatch);
        padUI.updateStats(TEX_SIZE, state.brushSize, 'init');

        state.clear = () => {
            fillBaseGrid(field, fullPixels, TEX_SIZE);
            dataTexture.updateData(fullPixels, 0, 0, TEX_SIZE, TEX_SIZE);
            padUI.updateStats(TEX_SIZE, state.brushSize, 'clear');
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.autoPatch) {
                const sec = time * 0.001;
                const u = 0.5 + Math.cos(sec * 1.4) * 0.34;
                const v = 0.5 + Math.sin(sec * 2.1) * 0.34;
                applyBrushPatch(u, v);
            }
        });

        renderTestPane(redGPUContext, state, () => {
            padUI.updateStats(TEX_SIZE, state.brushSize, 'ready');
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createThermalLut = () => {
    const lut = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
        const t = i / 255;
        let r, g, b;
        if (t < 0.25) {
            const k = t / 0.25;
            r = k * 90;
            g = k * 15;
            b = 28 + k * 120;
        } else if (t < 0.55) {
            const k = (t - 0.25) / 0.30;
            r = 90 + k * 145;
            g = 15 + k * 45;
            b = 148 * (1 - k);
        } else if (t < 0.82) {
            const k = (t - 0.55) / 0.27;
            r = 235 + k * 20;
            g = 60 + k * 165;
            b = k * 30;
        } else {
            const k = (t - 0.82) / 0.18;
            r = 255;
            g = 225 + k * 30;
            b = 30 + k * 225;
        }
        lut[i * 3] = Math.min(255, Math.max(0, r | 0));
        lut[i * 3 + 1] = Math.min(255, Math.max(0, g | 0));
        lut[i * 3 + 2] = Math.min(255, Math.max(0, b | 0));
    }
    return lut;
};

const fillBaseGrid = (field, fullPixels, size) => {
    field.fill(0);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const off = (y * size + x) * 4;
            const grid = (x % 32 === 0 || y % 32 === 0) ? 44 : 18;
            fullPixels[off] = grid;
            fullPixels[off + 1] = grid + 10;
            fullPixels[off + 2] = grid + 34;
            fullPixels[off + 3] = 255;
        }
    }
};

const createBrushPadUI = (onBrush) => {
    const wrap = document.createElement('div');
    wrap.className = 'data-pad-wrap';

    const title = document.createElement('div');
    title.className = 'data-pad-title';
    title.textContent = 'TypedArray Partial Brush (No Canvas)';

    const surface = document.createElement('div');
    surface.className = 'data-pad-surface';

    const hint = document.createElement('div');
    hint.className = 'data-pad-hint';
    hint.textContent = 'Drag here to paint & upload only the brush patch';

    const patchBox = document.createElement('div');
    patchBox.className = 'data-pad-patch-box';

    surface.appendChild(hint);
    surface.appendChild(patchBox);

    const stats = document.createElement('div');
    stats.className = 'data-pad-stats';
    const lineFull = document.createElement('div');
    const linePatch = document.createElement('div');
    const lineSaving = document.createElement('div');
    lineSaving.className = 'data-pad-saving';
    stats.appendChild(lineFull);
    stats.appendChild(linePatch);
    stats.appendChild(lineSaving);

    wrap.appendChild(title);
    wrap.appendChild(surface);
    wrap.appendChild(stats);
    document.body.appendChild(wrap);

    let painting = false;
    const applyAt = (ev) => {
        const rect = surface.getBoundingClientRect();
        const u = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
        const v = Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height));
        hint.style.opacity = '0';
        onBrush(u, v);
    };

    surface.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        painting = true;
        surface.setPointerCapture(ev.pointerId);
        applyAt(ev);
    });
    surface.addEventListener('pointermove', (ev) => {
        if (!painting) return;
        ev.stopPropagation();
        applyAt(ev);
    });
    const endPaint = (ev) => {
        if (!painting) return;
        ev.stopPropagation();
        painting = false;
    };
    surface.addEventListener('pointerup', endPaint);
    surface.addEventListener('pointercancel', endPaint);

    return {
        showPatchRect(x, y, w, h, texSize) {
            patchBox.style.left = `${(x / texSize) * 100}%`;
            patchBox.style.top = `${(y / texSize) * 100}%`;
            patchBox.style.width = `${(w / texSize) * 100}%`;
            patchBox.style.height = `${(h / texSize) * 100}%`;
            patchBox.style.opacity = '1';
        },
        updateStats(texSize, patchSize, tag) {
            const fullBytes = texSize * texSize * 4;
            const patchBytes = patchSize * patchSize * 4;
            const savedPct = ((1 - patchBytes / fullBytes) * 100).toFixed(1);
            lineFull.textContent = `Full:  ${texSize}x${texSize} (${(fullBytes / 1024).toFixed(1)} KB)`;
            linePatch.textContent = `Patch: ${patchSize}x${patchSize} (${(patchBytes / 1024).toFixed(1)} KB) [${tag}]`;
            lineSaving.textContent = `Partial Bandwidth Saved: ${savedPct}%`;
        },
    };
};

const renderTestPane = (redGPUContext, state, onBrushSizeChange) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Partial Update', expanded: true});
            folder.addBinding(state, 'brushSize', {
                options: {
                    '16 x 16': 16,
                    '32 x 32': 32,
                    '64 x 64': 64,
                },
            }).on('change', onBrushSizeChange);
            folder.addBinding(state, 'autoPatch');
            folder.addButton({title: 'Clear Data'}).on('click', () => state.clear());
        },
    });
};
