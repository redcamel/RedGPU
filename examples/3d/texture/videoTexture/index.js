import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] VideoTexture - 비디오 파일 재생 예제
 * [EN] VideoTexture - Video File Playback Example
 *
 * [KO] 공개 CC0 비디오 URL 또는 로컬 비디오 파일을 VideoTexture로 3면 3D 미디어월 스크린에 실시간 재생합니다.
 * [EN] Plays a public CC0 video URL or local video file on a 3-panel 3D media wall using VideoTexture.
 */

const SAMPLE_VIDEO_URL = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 11.5;
        controller.tilt = -12;
        controller.centerY = 1.65;

        redGPUContext.backgroundColor.setColorByHEX('#0b101d');
        const scene = new RedGPU.Display.Scene();

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.direction = [-0.5, -1.0, -0.7];
        directionalLight.intensity = 1.8;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        ibl.intensityMultiplier = 0.35;
        view.ibl = ibl;
        redGPUContext.addView(view);

        // [KO] 다크 스튜디오 무대 바닥
        // [EN] Dark studio stage floor
        const floorMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        floorMat.baseColorFactor = [0.06, 0.08, 0.12, 1.0];
        floorMat.metallicFactor = 0.25;
        floorMat.roughnessFactor = 0.45;
        const floor = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Ground(redGPUContext, 32, 32),
            floorMat
        );
        scene.addChild(floor);

        // [KO] 비디오 URL로 VideoTexture 생성 및 3면 3D 미디어월 스크린에 바인딩
        // [EN] Create VideoTexture from a video URL and bind it to a 3-panel 3D media wall
        const videoTexture = new RedGPU.Resource.VideoTexture(redGPUContext, SAMPLE_VIDEO_URL, {
            label: 'MediaWallVideo',
            autoUpdate: true,
        });
        const video = videoTexture.video;

        const screenMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, videoTexture);
        const bezelMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        bezelMaterial.baseColorFactor = [0.14, 0.17, 0.23, 1.0];
        bezelMaterial.metallicFactor = 0.85;
        bezelMaterial.roughnessFactor = 0.28;

        const panels = [
            {x: 0, z: 0, rotY: 0, w: 4.8, h: 2.7},
            {x: -4.6, z: 1.0, rotY: 26, w: 3.6, h: 2.025},
            {x: 4.6, z: 1.0, rotY: -26, w: 3.6, h: 2.025},
        ];

        panels.forEach(({x, z, rotY, w, h}) => {
            const group = new RedGPU.Display.Group3D(redGPUContext);
            group.setPosition(x, h * 0.5 + 0.35, z);
            group.rotationY = rotY;
            scene.addChild(group);

            const bezel = new RedGPU.Display.Mesh(
                redGPUContext,
                new RedGPU.Primitive.Box(redGPUContext, w + 0.26, h + 0.26, 0.18),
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
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, videoTexture, screenMaterial, video);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, videoTexture, screenMaterial, video) => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'video/*';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);

    let currentObjectUrl = null;

    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file || !file.type.startsWith('video/')) return;
        if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
        currentObjectUrl = URL.createObjectURL(file);
        video.src = currentObjectUrl;
        video.play().catch(() => {
        });
    });

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'VideoTexture', expanded: true});
            folder.addBinding(videoTexture, 'autoUpdate');
            folder.addBinding(video, 'playbackRate', {min: 0.25, max: 2.0, step: 0.05});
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
