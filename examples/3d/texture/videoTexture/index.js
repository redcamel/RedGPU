import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] VideoTexture - 3D 미디어월 영상 재생 예제
 * [EN] VideoTexture - 3D Media Wall Video Playback Example
 *
 * [KO] 공개 CC0 비디오 URL 및 MediaStream을 VideoTexture로 연결해 3D 미디어월 스크린에 실시간 재생합니다.
 * [EN] Streams a public CC0 video URL and MediaStream through VideoTexture onto a 3D media wall in real time.
 */

const SAMPLE_VIDEO_URL = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const createProceduralStream = () => {
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = 640;
    srcCanvas.height = 360;
    const ctx2d = srcCanvas.getContext('2d');
    const stream = srcCanvas.captureStream(30);

    let phase = 0;
    const drawStreamFrame = (paused) => {
        if (!paused) phase += 0.03;
        const grad = ctx2d.createLinearGradient(0, 0, 640, 360);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#083344');
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, 640, 360);

        for (let i = 0; i < 24; i++) {
            const x = 32 + i * 24;
            const h = 40 + Math.abs(Math.sin(phase * 1.4 + i * 0.45)) * 150;
            ctx2d.fillStyle = i % 2 === 0 ? '#22d3ee' : '#a855f7';
            ctx2d.fillRect(x, 310 - h, 14, h);
        }

        ctx2d.strokeStyle = '#38bdf8';
        ctx2d.lineWidth = 4;
        ctx2d.beginPath();
        for (let x = 0; x <= 640; x += 8) {
            const y = 120 + Math.sin(x * 0.02 + phase * 2.2) * 36;
            if (x === 0) ctx2d.moveTo(x, y);
            else ctx2d.lineTo(x, y);
        }
        ctx2d.stroke();

        ctx2d.fillStyle = '#f8fafc';
        ctx2d.font = 'bold 28px monospace';
        ctx2d.fillText('RedGPU VideoTexture LIVE', 32, 54);
        ctx2d.fillStyle = '#38bdf8';
        ctx2d.font = '18px monospace';
        ctx2d.fillText(`FRAME ${Math.floor(phase * 25).toString().padStart(5, '0')}  |  640x360`, 32, 84);
    };

    drawStreamFrame(false);
    return {stream, drawStreamFrame};
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.5;
        controller.tilt = -10;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#0b101d');

        const light = new RedGPU.Light.DirectionalLight([-1, -2, -1]);
        scene.lightManager.addDirectionalLight(light);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 공개 CC0 비디오 URL로 VideoTexture 생성 (오프라인 시 프로시저럴 MediaStream 자동 폴백)
        // [EN] Create VideoTexture from a public CC0 video URL (falls back to procedural MediaStream if offline)
        const procedural = createProceduralStream();
        const streamState = {
            source: 'video',
        };

        const videoTexture = new RedGPU.Resource.VideoTexture(redGPUContext, SAMPLE_VIDEO_URL, {
            label: 'MediaWallVideo',
            autoUpdate: true,
        });
        const video = videoTexture.video;
        video.addEventListener('error', () => {
            if (streamState.source === 'video') {
                streamState.source = 'stream';
                video.removeAttribute('src');
                video.srcObject = procedural.stream;
                video.play().catch(() => {
                });
            }
        });

        const screenMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, videoTexture);
        const bezelMaterial = new RedGPU.Material.PhongMaterial(redGPUContext, '#1e293b');

        const panels = [
            {x: 0, z: 0, rotY: 0, w: 4.8, h: 2.7},
            {x: -4.6, z: 1.0, rotY: 26, w: 3.6, h: 2.025},
            {x: 4.6, z: 1.0, rotY: -26, w: 3.6, h: 2.025},
        ];

        panels.forEach(({x, z, rotY, w, h}) => {
            const group = new RedGPU.Display.Group3D(redGPUContext);
            group.setPosition(x, h * 0.5 + 0.4, z);
            group.rotationY = rotY;
            scene.addChild(group);

            const bezel = new RedGPU.Display.Mesh(
                redGPUContext,
                new RedGPU.Primitive.Box(redGPUContext, w + 0.25, h + 0.25, 0.18),
                bezelMaterial
            );
            group.addChild(bezel);

            const screen = new RedGPU.Display.Mesh(
                redGPUContext,
                new RedGPU.Primitive.Plane(redGPUContext, w, h),
                screenMaterial
            );
            screen.z = 0.1;
            group.addChild(screen);
        });

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (streamState.source === 'stream') {
                procedural.drawStreamFrame(video.paused);
            }
        });

        renderTestPane(redGPUContext, videoTexture, screenMaterial, video, procedural, streamState);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, videoTexture, screenMaterial, video, procedural, streamState) => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'video/*';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);

    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        streamState.source = 'local';
        video.srcObject = null;
        video.src = URL.createObjectURL(file);
        video.play().catch(() => {
        });
    });

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'VideoTexture', expanded: true});
            folder.addBinding(streamState, 'source', {
                options: {
                    'Public Video (CC0)': 'video',
                    'Procedural Stream': 'stream',
                },
            }).on('change', (ev) => {
                if (ev.value === 'video') {
                    video.srcObject = null;
                    video.src = SAMPLE_VIDEO_URL;
                    video.play().catch(() => {
                    });
                } else if (ev.value === 'stream') {
                    video.removeAttribute('src');
                    video.srcObject = procedural.stream;
                    video.play().catch(() => {
                    });
                }
            });
            folder.addBinding(videoTexture, 'autoUpdate');
            folder.addBinding(screenMaterial, 'opacity', {min: 0, max: 1, step: 0.01});
            folder.addButton({title: 'Play / Pause'}).on('click', () => {
                if (video.paused) video.play().catch(() => {
                });
                else video.pause();
            });
            folder.addButton({title: 'Load Local Video'}).on('click', () => {
                fileInput.click();
            });
        }
    });
};
