import * as RedGPU from "../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] VideoTexture - 비디오 파일 재생 예제
 * [EN] VideoTexture - Video File Playback Example
 *
 * [KO] 공개 CC0 비디오 URL 또는 로컬 비디오 파일을 VideoTexture로 3D 미디어월 스크린에 실시간 재생합니다.
 * [EN] Plays a public CC0 video URL or local video file on a 3D media wall using VideoTexture.
 */

const SAMPLE_VIDEO_URL = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.5;
        controller.tilt = -10;
        controller.centerY = 1.75;

        const scene = new RedGPU.Display.Scene();
        scene.useBackgroundColor = true;
        scene.backgroundColor.setColorByHEX('#0b101d');

        const light = new RedGPU.Light.DirectionalLight([-1, -2, -1]);
        scene.lightManager.addDirectionalLight(light);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 비디오 URL로 VideoTexture 생성 및 3면 3D 미디어월 스크린에 바인딩
        // [EN] Create VideoTexture from a video URL and bind it to a 3-panel 3D media wall
        const videoTexture = new RedGPU.Resource.VideoTexture(redGPUContext, SAMPLE_VIDEO_URL, {
            label: 'MediaWallVideo',
            autoUpdate: true,
        });
        const video = videoTexture.video;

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
        });

        renderTestPane(redGPUContext, videoTexture, screenMaterial, video);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, videoTexture, screenMaterial, video) => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'video/*';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);

    const ALLOWED_VIDEO_TYPES = new Set([
        'video/mp4',
        'video/webm',
        'video/ogg',
        'video/quicktime',
    ]);
    let currentObjectUrl = null;

    fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file || !file.type.startsWith('video/')) return;
        const mimeType = ALLOWED_VIDEO_TYPES.has(file.type) ? file.type : 'video/mp4';
        const buffer = await file.arrayBuffer();
        if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
        currentObjectUrl = URL.createObjectURL(new Blob([buffer], {type: mimeType}));
        video.src = currentObjectUrl;
        video.play().catch(() => {
        });
    });

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'VideoTexture', expanded: true});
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
