struct Constants {
    width: u32,
    height: u32,
    rowStrideU32: u32,
    _pad: u32,
}

@group(0) @binding(0) var<storage, read> inputRGBE: array<u32>;
@group(0) @binding(1) var<storage, read_write> outputHalf: array<u32>;
@group(0) @binding(2) var<uniform> constants: Constants;

const MAX_FLOAT16: f32 = 65504.0;

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
    let x = global_id.x;
    let y = global_id.y;

    if (x >= constants.width || y >= constants.height) {
        return;
    }

    let pixelIndex = y * constants.width + x;
    let packed = inputRGBE[pixelIndex];

    let r = f32(packed & 0xFFu);
    let g = f32((packed >> 8u) & 0xFFu);
    let b = f32((packed >> 16u) & 0xFFu);
    let e = (packed >> 24u) & 0xFFu;

    let scale = select(0.0, exp2(f32(i32(e) - 136)), e != 0u);
    let rgb = min(vec3<f32>(r, g, b) * scale, vec3<f32>(MAX_FLOAT16));

    let outputIndex = y * constants.rowStrideU32 + x * 2u;
    outputHalf[outputIndex] = pack2x16float(rgb.xy);
    outputHalf[outputIndex + 1u] = pack2x16float(vec2<f32>(rgb.z, 1.0));
}
