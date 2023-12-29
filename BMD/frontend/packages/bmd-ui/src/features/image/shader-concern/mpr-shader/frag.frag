#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;

const int REFINEMENT_STEPS = 4;
const int MAX_STEPS = 887;

uniform mat4 image_affine;
uniform mat4 tile_affine;
uniform mat4 clip_world;
// uniform highp ${sampler} image; // need isampler/usampler
uniform highp sampler2D colormap;
uniform vec2 window;
uniform float stepLength;
uniform float dataType; // 0 sampler; 1 isampler ; 2 usampler;

uniform highp sampler3D image;
uniform highp isampler3D iImage;
uniform highp usampler3D uImage;

/* pixel index in 3*3 kernel
    +---+---+---+
    | 0 | 1 | 2 |
    +---+---+---+
    | 3 | 4 | 5 |
    +---+---+---+
    | 6 | 7 | 8 |
    +---+---+---+
*/
#define UP_LEFT      0
#define UP           1
#define UP_RIGHT     2
#define LEFT         3
#define CENTER       4
#define RIGHT        5
#define DOWN_LEFT    6
#define DOWN         7
#define DOWN_RIGHT   8
vec2 KERNEL_STEP_MAT[] = vec2[9](vec2(-1.0f, 1.0f), vec2(0.0f, 1.0f), vec2(1.0f, 1.0f), vec2(-1.0f, 0.0f), vec2(0.0f, 0.0f), vec2(1.0f, 0.0f), vec2(-1.0f, -1.0f), vec2(0.0f, -1.0f), vec2(1.0f, -1.0f));

/* in order to accelerate exploring along tangent bidirectional, step by an increasing amount of pixels QUALITY(i) 
   the max step count is 12
    +-----------------+---+---+---+---+---+---+---+---+---+---+---+---+
    |step index       | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |10 |11 |
    +-----------------+---+---+---+---+---+---+---+---+---+---+---+---+
    |step pixels count|1.0|1.0|1.0|1.0|1.0|1.5|2.0|2.0|2.0|2.0|4.0|8.0|
    +-----------------+---+---+---+---+---+---+---+---+---+---+---+---+
*/

#define STEP_COUNT_MAX   12
float RGB2LUMA(vec3 color) {
          return dot(vec3(0.299f, 0.578f, 0.114f), color);
}
float QUALITY(int i) {
          if(i < 5)
                    return 1.0f;
          if(i == 5)
                    return 1.5f;
          if(i < 10)
                    return 2.0f;
          if(i == 10)
                    return 4.0f;
          if(i == 11)
                    return 8.0f;
}

#define EDGE_THRESHOLD_MIN  0.0312
#define EDGE_THRESHOLD_MAX  0.125
#define SUBPIXEL_QUALITY    0.75
#define GRADIENT_SCALE      0.25

// vec4 fxaa_3_11(highp ${sampler} color_buffer, vec2 uv, vec2 uv_step,float y ) {

//     // get luma of kernel
//     float luma_mat[9];
//     vec3 uv3 = vec3(uv.x,y,uv.y);
//     // L = 0.299 * R + 0.587 * G + 0.114 * B

//     for (int i = 0; i < 9; i++) {
//       vec2 uv0 = uv + uv_step * KERNEL_STEP_MAT[i];
//       vec3 uv01= vec3(uv0.x,y,uv0.y);
//       luma_mat[i] = RGB2LUMA(vec4(texture(color_buffer,uv01)).xyz);
//     }

//     // detecting where to apply FXAA, return the pixel color if not
//     float luma_min = min(luma_mat[CENTER], min(min(luma_mat[UP], luma_mat[DOWN]), min(luma_mat[LEFT], luma_mat[RIGHT])));
//     float luma_max = max(luma_mat[CENTER], max(max(luma_mat[UP], luma_mat[DOWN]), max(luma_mat[LEFT], luma_mat[RIGHT])));
//     float luma_range = luma_max - luma_min;
//     if(luma_range < max(EDGE_THRESHOLD_MIN, luma_max * EDGE_THRESHOLD_MAX)) {

//       return vec4(texture(color_buffer, uv3));      
//     }

//     // choosing edge tangent
//     // horizontal: |(upleft-left)-(left-downleft)|+2*|(up-center)-(center-down)|+|(upright-right)-(right-downright)|
//     // vertical: |(upright-up)-(up-upleft)|+2*|(right-center)-(center-left)|+|(downright-down)-(down-downleft)|
//     float luma_horizontal = 
//         abs(luma_mat[UP_LEFT] + luma_mat[DOWN_LEFT] - 2.0 * luma_mat[LEFT])
//         + 2.0 * abs(luma_mat[UP] + luma_mat[DOWN] - 2.0 * luma_mat[CENTER])
//         + abs(luma_mat[UP_RIGHT] + luma_mat[DOWN_RIGHT] - 2.0 * luma_mat[RIGHT]);
//     float luma_vertical = 
//         abs(luma_mat[UP_LEFT] + luma_mat[UP_RIGHT] - 2.0 * luma_mat[UP])
//         + 2.0 * abs(luma_mat[LEFT] + luma_mat[RIGHT] - 2.0 * luma_mat[CENTER])
//         + abs(luma_mat[DOWN_LEFT] + luma_mat[DOWN_RIGHT] - 2.0 * luma_mat[DOWN]);
//     bool is_horizontal = luma_horizontal > luma_vertical;

//     // choosing edge normal 
//     float gradient_down_left = (is_horizontal ? luma_mat[DOWN] : luma_mat[LEFT]) - luma_mat[CENTER];
//     float gradient_up_right = (is_horizontal ? luma_mat[UP] : luma_mat[RIGHT]) - luma_mat[CENTER];
//     bool is_down_left = abs(gradient_down_left) > abs(gradient_up_right);

//     // get the tangent uv step vector and the normal uv step vector
//     vec2 step_tangent = (is_horizontal ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) * uv_step;
//     vec2 step_normal =  (is_down_left ? -1.0 : 1.0) * (is_horizontal ? vec2(0.0, 1.0) : vec2(1.0, 0.0)) * uv_step;

//     // get the change rate of gradient in normal per pixel
//     float gradient = is_down_left ? gradient_down_left : gradient_up_right;

//     // start at middle point of tangent edge
//     vec2 uv_start = uv + 0.5 * step_normal;
//     float luma_average_start = luma_mat[CENTER] + 0.5 * gradient;    
//     //return vec4(luma_average_start, luma_average_start,luma_average_start, 1.0);

//     // explore along tangent bidirectional until reach the edge both
//     vec2 uv_pos = uv_start + step_tangent;
//     vec2 uv_neg = uv_start - step_tangent;

//     //return texture(iChannel0, uv_neg);

//     vec3 uv_pos3 = vec3(uv_pos.x,y,uv_pos.y);
//     vec3 uv_neg3 = vec3(uv_pos.x,y,uv_neg.y);

//     float delta_luma_pos = RGB2LUMA(vec4(texture(color_buffer, uv_pos3)).rgb) - luma_average_start;
//     float delta_luma_neg = RGB2LUMA(vec4(texture(color_buffer, uv_neg3)).rgb) - luma_average_start;

//     bool reached_pos = abs(delta_luma_pos) > GRADIENT_SCALE * abs(gradient);
//     bool reached_neg = abs(delta_luma_neg) > GRADIENT_SCALE * abs(gradient);
//     bool reached_both = reached_pos && reached_neg;

//     if (!reached_pos) uv_pos += step_tangent;
//     if (!reached_neg) uv_neg -= step_tangent;

//     if (!reached_both) {
//         for(int i = 2; i < STEP_COUNT_MAX; i++){
//             if(!reached_pos) delta_luma_pos = RGB2LUMA(vec4(texture(color_buffer, uv_pos3)).rgb) - luma_average_start;
//             if(!reached_neg) delta_luma_neg = RGB2LUMA(vec4(texture(color_buffer, uv_neg3)).rgb) - luma_average_start;

//             bool reached_pos = abs(delta_luma_pos) > GRADIENT_SCALE * abs(gradient);
//             bool reached_neg = abs(delta_luma_neg) > GRADIENT_SCALE * abs(gradient);
//             bool reached_both = reached_pos && reached_neg;

//             if (!reached_pos) uv_pos += (QUALITY(i) * step_tangent);
//             if (!reached_neg) uv_neg -= (QUALITY(i) * step_tangent);

//             if (reached_both) break;
//         }
//     }

//     //return texture(iChannel0, uv_neg);

//     // estimating offset
//     float length_pos = max(abs(uv_pos - uv_start).x, abs(uv_pos - uv_start).y);
//     float length_neg = max(abs(uv_neg - uv_start).x, abs(uv_neg - uv_start).y);
//     bool is_pos_near = length_pos < length_neg;

//     float pixel_offset = -1.0 * (is_pos_near ? length_pos : length_neg) / (length_pos + length_neg) + 0.5;

//     // no offset if the bidirectional point is too far
//     if(((is_pos_near ? delta_luma_pos : delta_luma_neg) < 0.0) == (luma_mat[CENTER] < luma_average_start)) pixel_offset = 0.0;

//     // subpixel antialiasing
//     float luma_average_center = 0.0;
//     float average_weight_mat[] = float[9](
//         1.0, 2.0, 1.0,
//         2.0, 0.0, 2.0,
//         1.0, 2.0, 1.0
//     );
//     for (int i = 0; i < 9; i++) luma_average_center += average_weight_mat[i] * luma_mat[i];
//     luma_average_center /= 12.0;

//     float subpixel_luma_range = clamp(abs(luma_average_center - luma_mat[CENTER]) / luma_range, 0.0, 1.0);
//     float subpixel_offset = (-2.0 * subpixel_luma_range + 3.0) * subpixel_luma_range * subpixel_luma_range;
//     subpixel_offset = subpixel_offset * subpixel_offset * SUBPIXEL_QUALITY;

//     // use the max offset between subpixel offset with before
//     pixel_offset = max(pixel_offset, subpixel_offset);

//     vec2 uv_new = uv + pixel_offset * step_normal;
//     vec3 t_coord = vec3(uv_new.x,y,uv_new.y);
//     return vec4(texture(color_buffer, t_coord));
// }

// float linearSample(vec3 texCoords) {

//   return vec4(texture(image,texcoords)).r;
// }
void main() {

          vec3 worldCoord = (clip_world * vec4(local_coord.xyz, 1.0f)).xyz;
          vec3 texcoords = (inverse(image_affine) * vec4(worldCoord, 1.0f)).xyz + 0.5f;
          vec3 tileCoord = (inverse(tile_affine) * vec4(worldCoord, 1.0f)).xyz + 0.5f;

          float rValue = 0.0f;
          if(texcoords.x >= 0.0f && texcoords.y >= 0.0f && texcoords.z >= 0.0f && texcoords.x <= 1.0f && texcoords.y <= 1.0f && texcoords.z <= 1.0f) {
        // rValue= cast_mip(start_LocalCoord,step_Vector,int(step_counts));
        // rValue = sample1(local_coord.xyz);

                    vec2 uv = texcoords.xz;
                    vec2 uvStep = uv / gl_FragCoord.xy;
        // rValue = fxaa_3_11(dataType == 0.0?image:dataType == 1.0?iImage:uImage,uv,uvStep,texcoords.y).r;
// rValue = vec4(texture(iImage, texcoords)).r;
                    // rValue = sample1(local_coord);
                    // float x = sample1(local_coord);

                    vec3 tt = vec3(0.5f, 0.5f, 0.5f);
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
                    float r_throughWindow = (rValue - window.x) / (window.y - window.x);
                    float val = max(min(r_throughWindow, 0.99999f), 0.0f);
                    color = vec4(texture(colormap, vec2(val, 0.5f)).xyz, 1.0f);

          } else if(tileCoord.x > 0.0f && tileCoord.x < 1.0f && tileCoord.z > 0.0f && tileCoord.z < 1.0f) {
                    color = vec4(0.0f, 0.0f, 0.0f, 1.0f);
          } else {
                    rValue = 0.0f;
                    color = vec4(1.0f, 1.0f, 1.0f, 1.0f);
          }

//     color = vec4(0.0,0.0,0.0,1.0);
}