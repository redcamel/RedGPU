import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Keyboard Event 예제
 * [EN] Keyboard Event example
 *
 * [KO] redGPUContext.keyboardKeyBuffer를 매 프레임 직접 읽어 3D PBR 유닛의 이동·회전·부스트·점프와 실시간 키캡 HUD를 제어합니다.
 * [EN] Reads redGPUContext.keyboardKeyBuffer directly every frame to drive 3D PBR unit movement, turning, boost, jump, and a live keycap HUD.
 */

const KEY_FORWARD = ['w', 'W', 'ArrowUp'];
const KEY_BACKWARD = ['s', 'S', 'ArrowDown'];
const KEY_LEFT = ['a', 'A', 'ArrowLeft'];
const KEY_RIGHT = ['d', 'D', 'ArrowRight'];
const KEY_TURN_LEFT = ['q', 'Q'];
const KEY_TURN_RIGHT = ['e', 'E'];
const KEY_BOOST = ['Shift'];
const KEY_JUMP = [' '];

const isAnyKeyPressed = (buffer, keys) => {
    for (let i = 0; i < keys.length; i++) {
        if (buffer[keys[i]]) return true;
    }
    return false;
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 9.2;
        controller.tilt = -20;
        controller.pan = 42;
        controller.centerY = 0.7;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 20000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 12000);
        view.skybox.blur = 0.82;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.8, -1], '#fff7ed', 95000);
        scene.lightManager.addDirectionalLight(directionalLight);

        createStudioArena(redGPUContext, scene);
        const {unit, visorMaterial} = createPlayerUnit(redGPUContext, scene);
        const keycapHud = redGPUContext.detector.isMobile ? null : createKeycapHud();

        const {keyboardKeyBuffer} = redGPUContext;
        const config = {
            moveSpeed: 7.0,
            boostMultiplier: 1.9,
            turnSpeed: 130.0,
            jumpForce: 8.5,
            gravity: 22.0,
        };
        const inputState = {
            pressedKeys: 'None',
        };

        const activeKeys = [];
        let lastTime = 0;
        let velocityY = 0;
        let isGrounded = true;
        let prevBoost = false;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = lastTime === 0 ? 0.016 : Math.min((time - lastTime) * 0.001, 0.05);
            lastTime = time;

            // [KO] keyboardKeyBuffer를 직접 읽어 입력 축 계산
            // [EN] Read keyboardKeyBuffer directly to compute input axes
            const forward = (isAnyKeyPressed(keyboardKeyBuffer, KEY_FORWARD) ? 1 : 0)
                - (isAnyKeyPressed(keyboardKeyBuffer, KEY_BACKWARD) ? 1 : 0);
            const strafe = (isAnyKeyPressed(keyboardKeyBuffer, KEY_RIGHT) ? 1 : 0)
                - (isAnyKeyPressed(keyboardKeyBuffer, KEY_LEFT) ? 1 : 0);
            const turn = (isAnyKeyPressed(keyboardKeyBuffer, KEY_TURN_LEFT) ? 1 : 0)
                - (isAnyKeyPressed(keyboardKeyBuffer, KEY_TURN_RIGHT) ? 1 : 0);
            const isBoosting = isAnyKeyPressed(keyboardKeyBuffer, KEY_BOOST);
            const jumpPressed = isAnyKeyPressed(keyboardKeyBuffer, KEY_JUMP);

            if (turn !== 0) {
                unit.rotationY += turn * config.turnSpeed * dt;
            }

            if (forward !== 0 || strafe !== 0) {
                // [KO] 현재 카메라가 바라보는 수평 전방(fwd) 및 우측(right) 벡터 계산
                // [EN] Compute horizontal forward and right vectors from the current camera view
                const camToTargetX = controller.centerX - controller.camera.x;
                const camToTargetZ = controller.centerZ - controller.camera.z;
                const camLen = Math.hypot(camToTargetX, camToTargetZ) || 1;
                const fwdX = camToTargetX / camLen;
                const fwdZ = camToTargetZ / camLen;
                const rightX = -fwdZ;
                const rightZ = fwdX;

                const len = Math.hypot(forward, strafe);
                const nf = forward / len;
                const ns = strafe / len;
                const moveX = fwdX * nf + rightX * ns;
                const moveZ = fwdZ * nf + rightZ * ns;
                const speed = config.moveSpeed * (isBoosting ? config.boostMultiplier : 1.0);

                unit.x += moveX * speed * dt;
                unit.z += moveZ * speed * dt;

                // [KO] Q/E 수동 회전 중이 아닐 때 이동 방향으로 유닛 앞면(-Z)을 부드럽게 정렬
                // [EN] Smoothly orient unit front (-Z) toward movement direction when not manually turning
                if (turn === 0) {
                    const targetYaw = (Math.atan2(-moveX, -moveZ) * 180) / Math.PI;
                    const diff = ((targetYaw - unit.rotationY + 540) % 360) - 180;
                    unit.rotationY += diff * Math.min(1, 12 * dt);
                }
            }

            if (jumpPressed && isGrounded) {
                velocityY = config.jumpForce;
                isGrounded = false;
            }
            if (!isGrounded) {
                velocityY -= config.gravity * dt;
                unit.y += velocityY * dt;
                if (unit.y <= 0) {
                    unit.y = 0;
                    velocityY = 0;
                    isGrounded = true;
                }
            }

            if (isBoosting !== prevBoost) {
                prevBoost = isBoosting;
                visorMaterial.emissiveFactor = isBoosting ? [1.0, 0.45, 0.12] : [0.15, 0.78, 1.0];
            }

            controller.centerX = unit.x;
            controller.centerY = unit.y + 0.8;
            controller.centerZ = unit.z;

            // [KO] Zero-GC 재사용 배열로 활성 키 문자열 및 HUD 동기화
            // [EN] Sync active key label and HUD using a reused array (Zero-GC)
            activeKeys.length = 0;
            for (const key in keyboardKeyBuffer) {
                if (keyboardKeyBuffer[key]) {
                    activeKeys.push(key === ' ' ? 'Space' : key);
                }
            }
            inputState.pressedKeys = activeKeys.length ? activeKeys.join(', ') : 'None';

            if (keycapHud) keycapHud.update(keyboardKeyBuffer);
        });

        renderTestPane(redGPUContext, config, inputState);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createFloorTileDataUrl = () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#5a6270';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#737d8e';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 126, 126);
    return c.toDataURL('image/png');
};

const createStudioArena = (redGPUContext, scene) => {
    const floorTex = new RedGPU.Resource.BitmapTexture(redGPUContext, createFloorTileDataUrl());
    const floorMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    floorMat.baseColorTexture = floorTex;
    floorMat.baseColorFactor = [0.24, 0.27, 0.33, 1.0];
    floorMat.baseColorTextureSampler = new RedGPU.Resource.Sampler(redGPUContext, {
        addressModeU: RedGPU.GPU_ADDRESS_MODE.REPEAT,
        addressModeV: RedGPU.GPU_ADDRESS_MODE.REPEAT,
        maxAnisotropy: 16,
    });
    floorMat.textureScale = [60, 60];
    floorMat.roughnessFactor = 0.82;
    floorMat.metallicFactor = 0.08;

    const floor = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Plane(redGPUContext, 160, 160),
        floorMat
    );
    floor.rotationX = -90;
    floor.receiveShadow = true;
    scene.addChild(floor);

    // [KO] 이동 속도감과 공간 시차를 체감할 랜드마크 메탈릭 기둥 배치
    // [EN] Place metallic landmark pillars for movement parallax and spatial depth
    const pillarGeo = new RedGPU.Primitive.Box(redGPUContext, 0.9, 3.6, 0.9);
    const capGeo = new RedGPU.Primitive.Box(redGPUContext, 0.96, 0.12, 0.96);
    const pillarMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    pillarMat.baseColorFactor = [0.28, 0.32, 0.40, 1.0];
    pillarMat.metallicFactor = 0.72;
    pillarMat.roughnessFactor = 0.28;

    const capMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    capMat.baseColorFactor = [0.15, 0.78, 1.0, 1.0];
    capMat.emissiveFactor = [0.12, 0.55, 0.85];
    capMat.roughnessFactor = 0.3;

    const rings = [
        {radius: 12, count: 6, phase: Math.PI / 6},
        {radius: 22, count: 10, phase: 0.2},
    ];
    rings.forEach(({radius, count, phase}) => {
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + phase;
            const px = Math.cos(angle) * radius;
            const pz = Math.sin(angle) * radius;

            const pillar = new RedGPU.Display.Mesh(redGPUContext, pillarGeo, pillarMat);
            pillar.setPosition(px, 1.8, pz);
            pillar.castShadow = true;
            pillar.receiveShadow = true;
            scene.addChild(pillar);

            const cap = new RedGPU.Display.Mesh(redGPUContext, capGeo, capMat);
            cap.setPosition(px, 3.66, pz);
            scene.addChild(cap);
        }
    });
};

const createPlayerUnit = (redGPUContext, scene) => {
    const unit = new RedGPU.Display.Group3D();
    scene.addChild(unit);

    const bodyMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    bodyMat.baseColorFactor = [0.78, 0.82, 0.88, 1.0];
    bodyMat.metallicFactor = 0.82;
    bodyMat.roughnessFactor = 0.22;

    const trimMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    trimMat.baseColorFactor = [0.14, 0.17, 0.22, 1.0];
    trimMat.metallicFactor = 0.65;
    trimMat.roughnessFactor = 0.35;

    const visorMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    visorMaterial.baseColorFactor = [0.1, 0.15, 0.2, 1.0];
    visorMaterial.emissiveFactor = [0.15, 0.78, 1.0];
    visorMaterial.roughnessFactor = 0.15;

    const body = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 1.3, 0.95, 1.5),
        bodyMat
    );
    body.y = 0.55;
    body.castShadow = true;
    body.receiveShadow = true;
    unit.addChild(body);

    const base = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 1.42, 0.16, 1.62),
        trimMat
    );
    base.y = 0.08;
    base.castShadow = true;
    unit.addChild(base);

    // [KO] 전방(-Z) 방향을 즉각 식별하는 랩어라운드 발광 바이저
    // [EN] Wrap-around emissive front visor (-Z) for immediate heading clarity
    const visor = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 1.34, 0.24, 0.42),
        visorMaterial
    );
    visor.setPosition(0, 0.70, -0.58);
    unit.addChild(visor);

    const fin = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.22, 0.24, 0.65),
        trimMat
    );
    fin.setPosition(0, 1.14, 0.2);
    fin.castShadow = true;
    unit.addChild(fin);

    return {unit, visorMaterial};
};

const createKeycapHud = () => {
    const hud = document.createElement('div');
    hud.style.cssText = `
        position: fixed;
        bottom: 112px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: flex-end;
        gap: 10px;
        pointer-events: none;
        z-index: 10;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    `;

    const makeKey = (label, keys, width = 34) => {
        const el = document.createElement('div');
        el.textContent = label;
        el.style.cssText = `
            width: ${width}px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 7px;
            font-size: 12px;
            font-weight: 700;
            color: rgba(255, 255, 255, 0.72);
            background: rgba(15, 23, 42, 0.72);
            border: 1px solid rgba(255, 255, 255, 0.16);
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
            transition: background 80ms ease, color 80ms ease, border-color 80ms ease, transform 80ms ease;
        `;
        return {el, keys, active: false};
    };

    const items = [
        makeKey('Q', KEY_TURN_LEFT),
        makeKey('W', KEY_FORWARD),
        makeKey('E', KEY_TURN_RIGHT),
        makeKey('A', KEY_LEFT),
        makeKey('S', KEY_BACKWARD),
        makeKey('D', KEY_RIGHT),
        makeKey('Shift', KEY_BOOST, 56),
        makeKey('Space', KEY_JUMP, 76),
    ];

    const wasdGrid = document.createElement('div');
    wasdGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,34px);gap:5px;';
    for (let i = 0; i < 6; i++) wasdGrid.appendChild(items[i].el);

    const modRow = document.createElement('div');
    modRow.style.cssText = 'display:flex;gap:5px;';
    modRow.appendChild(items[6].el);
    modRow.appendChild(items[7].el);

    hud.appendChild(wasdGrid);
    hud.appendChild(modRow);
    document.body.appendChild(hud);

    return {
        update(buffer) {
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const pressed = isAnyKeyPressed(buffer, item.keys);
                if (pressed !== item.active) {
                    item.active = pressed;
                    item.el.style.background = pressed ? 'rgba(56, 189, 248, 0.9)' : 'rgba(15, 23, 42, 0.72)';
                    item.el.style.color = pressed ? '#0f172a' : 'rgba(255, 255, 255, 0.72)';
                    item.el.style.borderColor = pressed ? '#7dd3fc' : 'rgba(255, 255, 255, 0.16)';
                    item.el.style.transform = pressed ? 'translateY(1px)' : 'none';
                }
            }
        }
    };
};

const renderTestPane = (redGPUContext, config, inputState) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const inputFolder = pane.addFolder({title: 'keyboardKeyBuffer', expanded: true});
            inputFolder.addBinding(inputState, 'pressedKeys', {readonly: true, interval: 50});

            const controlFolder = pane.addFolder({title: 'Movement', expanded: true});
            controlFolder.addBinding(config, 'moveSpeed', {min: 2, max: 20, step: 0.5});
            controlFolder.addBinding(config, 'boostMultiplier', {min: 1.2, max: 3.0, step: 0.1});
            controlFolder.addBinding(config, 'turnSpeed', {min: 40, max: 240, step: 5});
            controlFolder.addBinding(config, 'jumpForce', {min: 3, max: 16, step: 0.5});
        }
    });
};
