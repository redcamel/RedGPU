/**
 * [KO] 반구 환경광(HemisphereLight) 구조체 정의입니다. (48 Bytes, 16바이트 정렬)
 * [EN] Definition of the HemisphereLight structure (48 Bytes, 16-byte aligned).
 */
struct HemisphereLight {
    skyColor: vec3<f32>,
    intensity: f32,
    groundColor: vec3<f32>,
    pad0: f32,
    direction: vec3<f32>,
    pad1: f32
};
