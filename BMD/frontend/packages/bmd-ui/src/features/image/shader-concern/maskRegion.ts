import { camera$, DrawTargetTile } from "@chongming/imagew"
import { DataType, ImageMeta, ImageWindow, OutsideBodyValue } from "../base"
import { mat4, vec4 } from "gl-matrix"
import { getSamplerFromArrayType, Sampler } from "./utils"

const vertexSource = `#version 300 es
in vec4 position;

out vec4 local_coord;

void main() {
  gl_Position = position;
  local_coord = position;
}
`

export const fragmentSource = (
  sampler: Sampler,
  outsideBodyValue: OutsideBodyValue,
) => `#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;

uniform mat4 image_affine;
uniform mat4 tile_affine;
uniform mat4 clip_world;
uniform vec4 color1;
uniform highp ${sampler} image; // need isampler/usampler
uniform float region_value;
uniform float showEdge;
uniform float showRegion;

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
vec2 KERNEL_STEP_MAT[] = vec2[9](
    vec2(-1.0, 1.0), vec2(0.0, 1.0), vec2(1.0, 1.0),
    vec2(-1.0, 0.0), vec2(0.0, 0.0), vec2(1.0, 0.0),
    vec2(-1.0, -1.0), vec2(0.0, -1.0), vec2(1.0, -1.0)
);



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
  return dot(vec3(0.299, 0.578, 0.114), color);
}
float QUALITY(int i) {
    if (i < 5) return 1.0;
    if (i == 5) return 1.5;
    if (i < 10) return 2.0;
    if (i == 10) return 4.0;
    if (i == 11) return 8.0;
}




#define EDGE_THRESHOLD_MIN  0.0312
#define EDGE_THRESHOLD_MAX  0.125
#define SUBPIXEL_QUALITY    0.75
#define GRADIENT_SCALE      0.25


vec4 fxaa_3_11(highp ${sampler} color_buffer, vec2 uv, vec2 uv_step,float y ) {


  
    // get luma of kernel
    float luma_mat[9];
    vec3 uv3 = vec3(uv.x,y,uv.y);
    // L = 0.299 * R + 0.587 * G + 0.114 * B


    for (int i = 0; i < 9; i++) {
      vec2 uv0 = uv + uv_step * KERNEL_STEP_MAT[i];
      vec3 uv01= vec3(uv0.x,y,uv0.y);
      luma_mat[i] = RGB2LUMA(vec4(texture(color_buffer,uv01)).xyz);
    }
    
    // detecting where to apply FXAA, return the pixel color if not
    float luma_min = min(luma_mat[CENTER], min(min(luma_mat[UP], luma_mat[DOWN]), min(luma_mat[LEFT], luma_mat[RIGHT])));
    float luma_max = max(luma_mat[CENTER], max(max(luma_mat[UP], luma_mat[DOWN]), max(luma_mat[LEFT], luma_mat[RIGHT])));
    float luma_range = luma_max - luma_min;
    if(luma_range < max(EDGE_THRESHOLD_MIN, luma_max * EDGE_THRESHOLD_MAX)) {

      return vec4(texture(color_buffer, uv3));      
    }
    
    // choosing edge tangent
    // horizontal: |(upleft-left)-(left-downleft)|+2*|(up-center)-(center-down)|+|(upright-right)-(right-downright)|
    // vertical: |(upright-up)-(up-upleft)|+2*|(right-center)-(center-left)|+|(downright-down)-(down-downleft)|
    float luma_horizontal = 
        abs(luma_mat[UP_LEFT] + luma_mat[DOWN_LEFT] - 2.0 * luma_mat[LEFT])
        + 2.0 * abs(luma_mat[UP] + luma_mat[DOWN] - 2.0 * luma_mat[CENTER])
        + abs(luma_mat[UP_RIGHT] + luma_mat[DOWN_RIGHT] - 2.0 * luma_mat[RIGHT]);
    float luma_vertical = 
        abs(luma_mat[UP_LEFT] + luma_mat[UP_RIGHT] - 2.0 * luma_mat[UP])
        + 2.0 * abs(luma_mat[LEFT] + luma_mat[RIGHT] - 2.0 * luma_mat[CENTER])
        + abs(luma_mat[DOWN_LEFT] + luma_mat[DOWN_RIGHT] - 2.0 * luma_mat[DOWN]);
    bool is_horizontal = luma_horizontal > luma_vertical;
    
    // choosing edge normal 
    float gradient_down_left = (is_horizontal ? luma_mat[DOWN] : luma_mat[LEFT]) - luma_mat[CENTER];
    float gradient_up_right = (is_horizontal ? luma_mat[UP] : luma_mat[RIGHT]) - luma_mat[CENTER];
    bool is_down_left = abs(gradient_down_left) > abs(gradient_up_right);
    
    // get the tangent uv step vector and the normal uv step vector
    vec2 step_tangent = (is_horizontal ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) * uv_step;
    vec2 step_normal =  (is_down_left ? -1.0 : 1.0) * (is_horizontal ? vec2(0.0, 1.0) : vec2(1.0, 0.0)) * uv_step;
    
    // get the change rate of gradient in normal per pixel
    float gradient = is_down_left ? gradient_down_left : gradient_up_right;
    
    // start at middle point of tangent edge
    vec2 uv_start = uv + 0.5 * step_normal;
    float luma_average_start = luma_mat[CENTER] + 0.5 * gradient;    
    //return vec4(luma_average_start, luma_average_start,luma_average_start, 1.0);
    
    // explore along tangent bidirectional until reach the edge both
    vec2 uv_pos = uv_start + step_tangent;
    vec2 uv_neg = uv_start - step_tangent;
    
    //return texture(iChannel0, uv_neg);
    
    vec3 uv_pos3 = vec3(uv_pos.x,y,uv_pos.y);
    vec3 uv_neg3 = vec3(uv_pos.x,y,uv_neg.y);

    float delta_luma_pos = RGB2LUMA(vec4(texture(color_buffer, uv_pos3)).rgb) - luma_average_start;
    float delta_luma_neg = RGB2LUMA(vec4(texture(color_buffer, uv_neg3)).rgb) - luma_average_start;
    
    bool reached_pos = abs(delta_luma_pos) > GRADIENT_SCALE * abs(gradient);
    bool reached_neg = abs(delta_luma_neg) > GRADIENT_SCALE * abs(gradient);
    bool reached_both = reached_pos && reached_neg;
    
    if (!reached_pos) uv_pos += step_tangent;
    if (!reached_neg) uv_neg -= step_tangent;
    
    if (!reached_both) {
        for(int i = 2; i < STEP_COUNT_MAX; i++){
            if(!reached_pos) delta_luma_pos = RGB2LUMA(vec4(texture(color_buffer, uv_pos3)).rgb) - luma_average_start;
            if(!reached_neg) delta_luma_neg = RGB2LUMA(vec4(texture(color_buffer, uv_neg3)).rgb) - luma_average_start;
            
            bool reached_pos = abs(delta_luma_pos) > GRADIENT_SCALE * abs(gradient);
            bool reached_neg = abs(delta_luma_neg) > GRADIENT_SCALE * abs(gradient);
            bool reached_both = reached_pos && reached_neg;
            
            if (!reached_pos) uv_pos += (QUALITY(i) * step_tangent);
            if (!reached_neg) uv_neg -= (QUALITY(i) * step_tangent);
            
            if (reached_both) break;
        }
    }
    
    //return texture(iChannel0, uv_neg);
    
    // estimating offset
    float length_pos = max(abs(uv_pos - uv_start).x, abs(uv_pos - uv_start).y);
    float length_neg = max(abs(uv_neg - uv_start).x, abs(uv_neg - uv_start).y);
    bool is_pos_near = length_pos < length_neg;
    
    float pixel_offset = -1.0 * (is_pos_near ? length_pos : length_neg) / (length_pos + length_neg) + 0.5;
    
    // no offset if the bidirectional point is too far
    if(((is_pos_near ? delta_luma_pos : delta_luma_neg) < 0.0) == (luma_mat[CENTER] < luma_average_start)) pixel_offset = 0.0;
    
    // subpixel antialiasing
    float luma_average_center = 0.0;
    float average_weight_mat[] = float[9](
        1.0, 2.0, 1.0,
        2.0, 0.0, 2.0,
        1.0, 2.0, 1.0
    );
    for (int i = 0; i < 9; i++) luma_average_center += average_weight_mat[i] * luma_mat[i];
    luma_average_center /= 12.0;
    
    float subpixel_luma_range = clamp(abs(luma_average_center - luma_mat[CENTER]) / luma_range, 0.0, 1.0);
    float subpixel_offset = (-2.0 * subpixel_luma_range + 3.0) * subpixel_luma_range * subpixel_luma_range;
    subpixel_offset = subpixel_offset * subpixel_offset * SUBPIXEL_QUALITY;
    
    // use the max offset between subpixel offset with before
    pixel_offset = max(pixel_offset, subpixel_offset);
    
    vec2 uv_new = uv + pixel_offset * step_normal;
    vec3 t_coord = vec3(uv_new.x,y,uv_new.y);
    return vec4(texture(color_buffer, t_coord));
}



  void main() {

    vec3 worldCoord = (clip_world * vec4(local_coord.xyz,1.0)).xyz;
    vec3 texcoords = (inverse(image_affine) * vec4(worldCoord,1.0)).xyz + 0.5;
    vec3 tileCoord = (inverse(tile_affine) * vec4(worldCoord,1.0)).xyz + 0.5;

    float rValue = 0.0;
    if(texcoords.x>=0.0 && texcoords.y>=0.0 &&texcoords.z>=0.0
      && texcoords.x<=1.0 && texcoords.y<=1.0 &&texcoords.z<=1.0)  {

        vec2 uv = texcoords.xz;
        vec2 uvStep = uv / gl_FragCoord.xy;
        // rValue = fxaa_3_11(image,uv,uvStep,texcoords.y).r;
        rValue= vec4(texture(image,texcoords)).r;
        // color = vec4(0.5,1.0,0.5,0.6);

        // color =  color1;
      } else if(tileCoord.x > 0.0 && tileCoord.x< 1.0 && tileCoord.z > 0.0 
      && tileCoord.z < 1.0) {
        // color = vec4(0.0,0.0,0.0,0.5);
      } else {
        rValue = 0.0;
        // color = vec4(1.0,1.0,1.0,0.5);
      }
        // color = vec4(1.0,1.0,1.0,0.5);
        // color = vec4(rValue,rValue,rValue,0.8);
        // color = color1;

        if((region_value >rValue- 0.000001) && ((region_value < rValue + 0.000001))  ) {
          if(showRegion == 1.0) 
            {
              color = color1;
            }
          
        }

        if(rValue == 100.0 && showEdge == 1.0) {
          color = vec4(198.0/255.0,195.0/255.0,0.0,1.0);
        }

        // if(rValue == 28.0) {
        //   color = vec4(1.0,0.0,0.0,1.0);
        // }
        // if(rValue == region_value ) {
        //   color = color1;
        // }

        // color = vec4(showEdge,0.0,0.0,1.0);
  }
`

// TODO: 从Image的数据结构中删去data字段

export class DrawMaskRegion {
  /**
   *  目前仅支持f4,i2,u2
   */

  /**
   *   with tile, recon camera,planeModelMatrix,recon image
   */
  draw: (
    tile: DrawTargetTile,
    camera: camera$.SampleCamera,
    image: ImageMeta,
    texture: WebGLTexture,
    tileAffine: mat4,
    color: vec4,
    regionValue: number,
    showEdge: boolean,
    showRegion: boolean,
  ) => void
  unsubscribe: () => void

  dataType: DataType

  constructor(
    gl: WebGL2RenderingContext,
    dataType: DataType,
    outsideBodyValue: OutsideBodyValue,
  ) {
    // shaders
    this.dataType = dataType
    const vertex = gl.createShader(gl.VERTEX_SHADER)
    if (!vertex) {
      throw new Error(`Failed to create vertex shader`)
    }
    gl.shaderSource(vertex, vertexSource)
    gl.compileShader(vertex)
    if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(vertex))
      throw new Error(`Failed to compile vertex shader`)
    }

    const fragment = gl.createShader(gl.FRAGMENT_SHADER)

    if (!fragment) {
      throw new Error(`Failed to create fragment shader`)
    }
    gl.shaderSource(
      fragment,
      fragmentSource(getSamplerFromArrayType(dataType), outsideBodyValue),
      // fragmentSource2,
    )
    gl.compileShader(fragment)
    if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(fragment))
      throw new Error(`Failed to compile fragment shader`)
    }

    // program
    const program = gl.createProgram()
    if (!program) {
      throw new Error(`Failed to create program`)
    }
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      class WebGL2ProgramLinkError extends Error {
        constructor(msg: string | null) {
          super(msg ?? "")
          this.name = "WebGL2ProgramLinkErrorPlane2D"
        }
      }
      throw new WebGL2ProgramLinkError(gl.getProgramInfoLog(program))
    }

    gl.useProgram(program)

    // vertices buffer
    const positionBuffer = gl.createBuffer()
    if (!positionBuffer) {
      throw Error(`Failed to create buffer`)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      // new Float32Array([-0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5]),
      new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )

    const positionIndex = gl.getAttribLocation(program, "position")
    gl.enableVertexAttribArray(positionIndex)
    gl.vertexAttribPointer(positionIndex, 2, gl.FLOAT, false, 0, 0)

    // gl.bindVertexArray(null);

    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    // uniforms

    const clipWorldUniform = gl.getUniformLocation(program, "clip_world")

    const imageUniform = gl.getUniformLocation(program, "image")

    const imageAffineUniform = gl.getUniformLocation(program, "image_affine")
    const tileAffineUnitform = gl.getUniformLocation(program, "tile_affine")
    const color1Uniform = gl.getUniformLocation(program, "color1")
    const regionValueUniform = gl.getUniformLocation(program, "region_value")
    const shownEdgeUniform = gl.getUniformLocation(program, "showEdge")
    const shownRegionUniform = gl.getUniformLocation(program, "showRegion")

    gl.useProgram(null)

    this.draw = (
      tile: DrawTargetTile,
      camera: camera$.SampleCamera,
      image: ImageMeta,
      texture: WebGLTexture,
      tileAffine: mat4,
      color1: vec4,
      regionValue: number,
      showEdge: boolean,
      showRegion: boolean,
    ) => {
      tile.asDrawTarget()
      const clip2World = camera.clipWorld(tile)

      const imageAffine = image.affine

      gl.useProgram(program)
      // gl.bindVertexArray(vao);

      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer)
      gl.uniformMatrix4fv(clipWorldUniform, false, clip2World)

      gl.uniformMatrix4fv(imageAffineUniform, false, imageAffine)
      gl.uniformMatrix4fv(tileAffineUnitform, false, tileAffine)
      gl.uniform4fv(color1Uniform, color1)
      gl.uniform1f(regionValueUniform, regionValue)
      gl.uniform1f(shownEdgeUniform, showEdge ? 1.0 : 0.0)
      gl.uniform1f(shownRegionUniform, showRegion ? 1.0 : 0.0)

      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_3D, texture)
      gl.uniform1i(imageUniform, 0)

      gl.activeTexture(gl.TEXTURE1)

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      // gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.bindTexture(gl.TEXTURE_3D, null)
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.useProgram(null)
    }

    this.unsubscribe = () => {
      gl.deleteBuffer(positionBuffer)
      gl.deleteProgram(program)
      gl.deleteShader(fragment)
      gl.deleteShader(vertex)
      // gl.deleteTexture(texture);
    }
  }
}
