#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;

uniform mat4 image_affine;
uniform mat4 tile_affine;
uniform mat4 clip_world;
uniform float dataType; // 0 sampler; 1 isampler ; 2 usampler;

uniform highp sampler3D image;
uniform highp isampler3D iImage;
uniform highp usampler3D uImage;

float shift_right(float v, float amt) {

    v = floor(v) + 0.5f;
    return floor(v / exp2(amt));

}

float shift_left(float v, float amt) {

    return floor(v * exp2(amt) + 0.5f);

}

float mask_last(float v, float bits) {

    return mod(v, shift_left(1.0f, bits));

}

float extract_bits(float num, float from, float to) {

    from = floor(from + 0.5f);
    to = floor(to + 0.5f);
    return mask_last(shift_right(num, from), to - from);

}
vec4 encode_float(float val) {
    if(val == 0.0f)
        return vec4(0, 0, 0, 0);
    float sign = val > 0.0f ? 0.0f : 1.0f;
    val = abs(val);
    float exponent = floor(log2(val));
    float biased_exponent = exponent + 127.0f;
    float fraction = ((val / exp2(exponent)) - 1.0f) * 8388608.0f;
    float t = biased_exponent / 2.0f;
    float last_bit_of_biased_exponent = fract(t) * 2.0f;
    float remaining_bits_of_biased_exponent = floor(t);
    float byte4 = extract_bits(fraction, 0.0f, 8.0f) / 255.0f;
    float byte3 = extract_bits(fraction, 8.0f, 16.0f) / 255.0f;
    float byte2 = (last_bit_of_biased_exponent * 128.0f + extract_bits(fraction, 16.0f, 23.0f)) / 255.0f;
    float byte1 = (sign * 128.0f + remaining_bits_of_biased_exponent) / 255.0f;

    return vec4(byte4, byte3, byte2, byte1);
}

vec4 floatToBytes(float value) {
    // 使用位移和取模运算获取四个字节
    float byte0 = mod(value, 256.0f);
    float byte1 = mod(value * 256.0f, 256.0f);
    float byte2 = mod(value * 256.0f * 256.0f, 256.0f);
    float byte3 = mod(value * 256.0f * 256.0f * 256.0f, 256.0f);

    // 将四个字节组合成一个vec4
    return vec4(byte0, byte1, byte2, byte3) / 255.0f;
}

void main() {

    vec3 worldCoord = (clip_world * vec4(local_coord.xyz, 1.0f)).xyz;
    vec3 texcoords = (inverse(image_affine) * vec4(worldCoord, 1.0f)).xyz + 0.5f;
    vec3 tileCoord = (inverse(tile_affine) * vec4(worldCoord, 1.0f)).xyz + 0.5f;

    float rValue = 0.0f;
    if(texcoords.x >= 0.0f && texcoords.y >= 0.0f && texcoords.z >= 0.0f && texcoords.x <= 1.0f && texcoords.y <= 1.0f && texcoords.z <= 1.0f) {

        if(dataType == 1.0f) {
            rValue = vec4(texture(iImage, texcoords)).r;
        } else if(dataType == 0.0f) {
            rValue = vec4(texture(image, texcoords)).r;
        } else if(dataType == 2.0f) {
            rValue = vec4(texture(uImage, texcoords)).r;
        } else {
            rValue = 100.0f;
        }
        // rValue = vec4(texture(dataType == 0.0?image:dataType == 1.0?iImage:uImage,vec3(0.5,0.5,0.5))).r;
        // color = to_unit8(100.0f);
        color = encode_float(100.0f);
        // color = float32ToUint8(rValue);
        // color = vec4(rValue,rValue,rValue,1.0);
            // color = vec4(0.5f, 0.5f, 0.0f, 1.0f);
    } else if(tileCoord.x > 0.0f && tileCoord.x < 1.0f && tileCoord.z > 0.0f && tileCoord.z < 1.0f) {
        color = vec4(0.0f, 0.0f, 0.0f, 0.0f);
    } else {
        rValue = 0.0f;
        color = vec4(1.0f, 1.0f, 1.0f, 1.0f);
    }

}