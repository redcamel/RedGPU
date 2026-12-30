import {describe, expect, it, vi} from 'vitest';
import ColorRGB from '../../../src/color/ColorRGB';
import HemisphereLight from '../../../src/light/lights/HemisphereLight';
import LightManager from '../../../src/light/LightManager';
import SystemUniformUpdater from '../../../src/renderer/helperFunc/SystemUniformUpdater';
import type {WGSLStructMemberInfo} from '../../../src/resources/wgslParser/core/WGSLParserTypes';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

const createMockHemiMembers = (): Record<string, WGSLStructMemberInfo> => ({
    skyColor: {
        name: 'skyColor',
        uniformOffset: 0,
        stride: 12,
        isArray: false,
        View: Float32Array
    } as unknown as WGSLStructMemberInfo,
    intensity: {
        name: 'intensity',
        uniformOffset: 12,
        stride: 4,
        isArray: false,
        View: Float32Array
    } as unknown as WGSLStructMemberInfo,
    groundColor: {
        name: 'groundColor',
        uniformOffset: 16,
        stride: 12,
        isArray: false,
        View: Float32Array
    } as unknown as WGSLStructMemberInfo,
    direction: {
        name: 'direction',
        uniformOffset: 32,
        stride: 12,
        isArray: false,
        View: Float32Array
    } as unknown as WGSLStructMemberInfo,
});

describe('Phase 13 HemisphereLight', () => {
    it('기본값·ColorRGB 생성자 수용·skyColor/groundColor/lux 유효성 검증이 정상 동작해야 한다', () => {
        const defaultLight = new HemisphereLight();
        expect(defaultLight.skyColor).toBe(defaultLight.color);
        expect(defaultLight.groundColor).toBeInstanceOf(ColorRGB);
        expect(defaultLight.lux).toBe(50);
        expect(defaultLight.direction).toEqual([0, 1, 0]);
        expect(defaultLight.elevation).toBeCloseTo(90, 5);
        expect(defaultLight.azimuth).toBeCloseTo(0, 5);

        const sky = new ColorRGB(100, 180, 255);
        const ground = new ColorRGB(80, 50, 30);
        const customLight = new HemisphereLight(sky, ground, 120, [0, 3, 4]);
        expect(customLight.skyColor).toBe(sky);
        expect(customLight.groundColor).toBe(ground);
        expect(customLight.lux).toBe(120);

        expect(() => {
            customLight.lux = -1;
        }).toThrow();
        expect(() => {
            customLight.groundColor = '#ffffff' as unknown as ColorRGB;
        }).toThrow();
    });

    it('direction과 elevation/azimuth 구면 좌표가 양방향 동기화되어야 한다', () => {
        const light = new HemisphereLight();
        light.elevation = 0;
        light.azimuth = 90;
        expect(light.directionX).toBeCloseTo(0, 5);
        expect(light.directionY).toBeCloseTo(0, 5);
        expect(light.directionZ).toBeCloseTo(1, 5);

        light.direction = [0, 1, 0];
        expect(light.elevation).toBeCloseTo(90, 5);
        expect(light.direction).toBe(light.direction); // Zero-GC 재사용 튜플 검증
    });

    it('LightManager.hemisphereLight 등록·null 해제·removeAllLight/destroy 정리가 정상 동작해야 한다', () => {
        const lightManager = new LightManager();
        const hemi = new HemisphereLight('#87CEEB', '#4A3728', 80);

        expect(lightManager.hemisphereLight).toBeNull();
        lightManager.hemisphereLight = hemi;
        expect(lightManager.hemisphereLight).toBe(hemi);

        lightManager.hemisphereLight = null;
        expect(lightManager.hemisphereLight).toBeNull();

        lightManager.hemisphereLight = hemi;
        lightManager.removeAllLight();
        expect(lightManager.hemisphereLight).toBeNull();

        lightManager.hemisphereLight = hemi;
        lightManager.destroy();
        expect(lightManager.hemisphereLight).toBeNull();

        expect(() => {
            lightManager.hemisphereLight = {} as unknown as HemisphereLight;
        }).toThrow();
    });

    it('SystemUniformUpdater.updateHemisphereLight가 정규화·영벡터 폴백·null 초기화를 정확히 기록해야 한다', () => {
        const members = createMockHemiMembers();
        const f32 = new Float32Array(12);
        const u32 = new Uint32Array(f32.buffer);

        const hemi = new HemisphereLight('#ffffff', '#000000', 80, [0, 3, 4]);
        hemi.intensityMultiplier = 2;
        SystemUniformUpdater.updateHemisphereLight(hemi, members, f32, u32);
        expect(f32[3]).toBeCloseTo(160, 5); // intensity = lux * intensityMultiplier
        expect(f32[8]).toBeCloseTo(0, 5);   // normalized directionX
        expect(f32[9]).toBeCloseTo(0.6, 5); // normalized directionY
        expect(f32[10]).toBeCloseTo(0.8, 5);// normalized directionZ

        // 영벡터 입력 시 [0, 1, 0] 안전 폴백
        hemi.direction = [0, 0, 0];
        SystemUniformUpdater.updateHemisphereLight(hemi, members, f32, u32);
        expect(f32[8]).toBe(0);
        expect(f32[9]).toBe(1);
        expect(f32[10]).toBe(0);

        // null 시 intensity = 0 및 [0, 1, 0] 리셋
        SystemUniformUpdater.updateHemisphereLight(null, members, f32, u32);
        expect(f32[3]).toBe(0);
        expect(f32[9]).toBe(1);
    });
});
