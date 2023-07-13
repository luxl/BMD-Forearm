import { Endo } from "@chongming/fp";
import { camera$, DrawTargetTile } from "@chongming/imagew";
import { vec2 } from "gl-matrix";
import { DataType, ImageMeta, OutsideBodyValue } from "./utils";

type Sampler2D = "usampler2D" | "isampler2D" | "sampler2D";

const vertexSource2DForScout = `#version 300 es
in vec4 position;

out vec4 local_coord;

void main() {
  gl_Position = position;
  local_coord = position;
}
`;
export const fragmentSource2DForScout = (
  sampler: Sampler2D,
  outsideBodyValue: OutsideBodyValue
) => `#version 300 es
precision highp float;
in vec4 local_coord;
uniform mat4 clip_world;
out vec4 color;

uniform mat4 image_affine;
uniform highp ${sampler} image; // need isampler/usampler

uniform vec3 pixelSize;

float sample1(vec3 p) {
  vec3 wordCoord = (clip_world * vec4(p,1.0)).xyz;
  vec3 texcoords = (inverse(image_affine) * vec4(wordCoord,1.0)).xyz + 0.5;
  if(texcoords.x>=0.0 && texcoords.z>=0.0 
    && texcoords.x<=1.0  && texcoords.z<=1.0 )
    {
      return vec4(texture(image,vec2(texcoords.xz))).r;
    }
  else
    {
      return ${outsideBodyValue};
    }
}

float shift_right( float v, float amt ) {
    
  v = floor( v ) + 0.5;
  return floor( v / exp2( amt ) );

}

float shift_left( float v, float amt ) {

  return floor( v * exp2( amt ) + 0.5 );

}

float mask_last( float v, float bits ) {

  return mod( v, shift_left( 1.0, bits ) );

}

float extract_bits( float num, float from, float to ) {

  from = floor( from + 0.5 ); to = floor( to + 0.5 );
  return mask_last( shift_right( num, from ), to - from );

}
vec4 encode_float( float val ) {
  if ( val == 0.0 ) return vec4( 0, 0, 0, 0 );
  float sign = val > 0.0 ? 0.0 : 1.0;
  val = abs( val );
  float exponent = floor( log2( val ) );
  float biased_exponent = exponent + 127.0;
  float fraction = ( ( val / exp2( exponent ) ) - 1.0 ) * 8388608.0;
  float t = biased_exponent / 2.0;
  float last_bit_of_biased_exponent = fract( t ) * 2.0;
  float remaining_bits_of_biased_exponent = floor( t );
  float byte4 = extract_bits( fraction, 0.0, 8.0 ) / 255.0;
  float byte3 = extract_bits( fraction, 8.0, 16.0 ) / 255.0;
  float byte2 = ( last_bit_of_biased_exponent * 128.0 + extract_bits( fraction, 16.0, 23.0 ) ) / 255.0;
  float byte1 = ( sign * 128.0 + remaining_bits_of_biased_exponent ) / 255.0;

 
  return vec4( byte4, byte3, byte2, byte1 );
}
  void main() {
    vec4 world_coord = clip_world * vec4(local_coord.xyz,1.0);

    vec4 imageStart = image_affine * vec4(-0.5,-0.5,-0.5,1.0);
    vec4 imageEnd = image_affine * vec4(0.5,0.5,0.5,1.0);

    vec4 pixelWidth = fwidth(world_coord);
    vec4 pixelStart = vec4(world_coord.xyz-pixelWidth.xyz/2.0,1.0);
    vec4 pixelEnd = vec4(world_coord.xyz+pixelWidth.xyz/2.0,1.0);

    float xcounts = pixelWidth.x / pixelSize.x;
    float ycounts = pixelWidth.y / pixelSize.y;
    float zcounts = pixelWidth.z / pixelSize.z;

    float rValue = 0.0;

    int xNSelectStart = 0;
    int xNSelectEnd = -1;
    int yNSelectStart = 0;
    int yNSelectEnd = -1;
    int zNSelectStart = 0;
    int zNSelectEnd = -1;

    float xStartRatio = 0.0;
    float yStartRatio = 0.0;
    float zStartRatio = 0.0;

    float xEndRatio = 0.0;
    float yEndRatio = 0.0;
    float zEndRatio = 0.0;

   
      xNSelectStart =int (floor((pixelStart.x - imageStart.x) / pixelSize.x));
    
    
     xNSelectEnd = int(floor((pixelEnd.x - imageStart.x) / pixelSize.x));
    
  
   
      yNSelectStart = int(floor((pixelStart.y - imageStart.y)/ pixelSize.y));
    

   
      yNSelectEnd = int(floor((pixelEnd.y-imageStart.y)/pixelSize.y));
    

 
      zNSelectStart =int (floor((pixelStart.z - imageStart.z) / pixelSize.z));
    
  
      zNSelectEnd = int(floor((pixelEnd.z - imageStart.z) / pixelSize.z));
    

    if(xcounts ==0.0){
      xcounts = 1.0;
      xStartRatio = 1.0;
      xEndRatio = 1.0;
    }else{
      if(xNSelectStart == xNSelectEnd){
        float Ratio = abs(pixelStart.x - pixelEnd.x) / pixelSize.x;
        xStartRatio = Ratio;
        xEndRatio = Ratio;
      }else{
        xStartRatio = abs(imageStart.x + pixelSize.x * float(xNSelectStart+1) - pixelStart.x) / pixelSize.x;
        xEndRatio = abs(imageStart.x + pixelSize.x * float(xNSelectEnd) - pixelEnd.x) / pixelSize.x;
      }
    }

    if(ycounts ==0.0){
      ycounts = 1.0;
      yStartRatio = 1.0;
      yEndRatio = 1.0;
    }else{
      if(yNSelectStart == yNSelectEnd){
        float Ratio = abs(pixelStart.y - pixelEnd.y) / pixelSize.y;
        yStartRatio = Ratio;
        yEndRatio = Ratio;
      }else {
        yStartRatio = abs(imageStart.y + pixelSize.y * float(yNSelectStart+1) - pixelStart.y) / pixelSize.y;
        yEndRatio = abs(imageStart.y + pixelSize.y * float(yNSelectEnd) - pixelEnd.y) / pixelSize.y;
      }
    }

    if(zcounts ==0.0){
      zcounts = 1.0;
      zStartRatio = 1.0;
      zEndRatio = 1.0;
    }else{
      if(zNSelectStart == zNSelectEnd){
        float Ratio = abs(pixelStart.z - pixelEnd.z) / pixelSize.z;
        zStartRatio = Ratio;
        zEndRatio = Ratio;
      }else{
        zStartRatio = abs(imageStart.z + pixelSize.z * float(zNSelectStart+1) - pixelStart.z) / pixelSize.z;
        zEndRatio = abs(imageStart.z + pixelSize.z * float(zNSelectEnd) - pixelEnd.z) / pixelSize.z;
      }
    }

    for(int i =xNSelectStart;i<=xNSelectEnd;i++ ){
      for(int j =yNSelectStart;j<=yNSelectEnd;j++){
        for(int k=zNSelectStart;k<=zNSelectEnd;k++){
            float xRatio = 1.0;
            float yRatio = 1.0;
            float zRatio = 1.0;
            if(i == xNSelectStart){
              xRatio = xStartRatio;
            }else if ( i == xNSelectEnd){
              xRatio = xEndRatio;
            };
            if(j == yNSelectStart){
              yRatio = yStartRatio;
            }else if ( j == yNSelectEnd){
              yRatio = yEndRatio;
            };
            if(k == zNSelectStart){
              zRatio = zStartRatio;
            }else if ( k == zNSelectEnd){
              zRatio = zEndRatio;
            };
            float r = sample1((inverse(clip_world ) * vec4(
              imageStart.x + pixelSize.x * (float(i)+0.5),
              imageStart.y + pixelSize.y * (float(j)+0.5),
              imageStart.z + pixelSize.z * (float(k)+0.5) ,
              world_coord.w)).xyz);
            rValue = rValue + r * xRatio * yRatio * zRatio;

          }
        }
    }

    
    rValue = rValue / xcounts /zcounts / ycounts;

    color =  encode_float(rValue);
  }
`;

export class ScoutImage2DCorrectGetValue {
  draw: (
    tile: DrawTargetTile,
    camera: camera$.RadonCamera,
    image: ImageMeta,
    texture: WebGLTexture,
    position: vec2,
    setValue: (u: Endo<number>) => void
  ) => void;
  unsubscribe: () => void;

  // dataType: ArrayType;

  constructor(
    gl: WebGL2RenderingContext,
    dataType: DataType,
    outsideBodyValue: OutsideBodyValue
  ) {
    // shaders

    const vertex = gl.createShader(gl.VERTEX_SHADER);
    if (!vertex) {
      throw new Error(`Failed to create vertex shader`);
    }
    gl.shaderSource(vertex, vertexSource2DForScout);
    gl.compileShader(vertex);
    if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(vertex));
      throw new Error(`Failed to compile vertex shader`);
    }

    const fragment = gl.createShader(gl.FRAGMENT_SHADER);

    if (!fragment) {
      throw new Error(`Failed to create fragment shader`);
    }
    gl.shaderSource(
      fragment,
      fragmentSource2DForScout(
        getSampler2DFromArrayType(dataType),
        outsideBodyValue
      )
      // fragmentSource2,
    );
    gl.compileShader(fragment);
    if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(fragment));
      throw new Error(`Failed to compile fragment shader`);
    }

    // program
    const program = gl.createProgram();
    if (!program) {
      throw new Error(`Failed to create program`);
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      class WebGL2ProgramLinkError extends Error {
        constructor(msg: string | null) {
          super(msg ?? "");
          this.name = "WebGL2ProgramLinkErrorPlane2D";
        }
      }
      throw new WebGL2ProgramLinkError(gl.getProgramInfoLog(program));
    }

    gl.useProgram(program);

    // vertices buffer
    const positionBuffer = gl.createBuffer();
    if (!positionBuffer) {
      throw Error(`Failed to create buffer`);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      // new Float32Array([-0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5]),
      new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    // const positionIndex = gl.getAttribLocation(program, "position");
    const positionIndex = 2;
    gl.enableVertexAttribArray(positionIndex);
    gl.vertexAttribPointer(positionIndex, 2, gl.FLOAT, false, 0, 0);

    // gl.bindVertexArray(null);

    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    // uniforms

    const clipWorldUniform = gl.getUniformLocation(program, "clip_world");
    if (!clipWorldUniform) {
      console.error(gl.getError());
      console.error(gl.getProgramInfoLog(program));
      throw Error(`Failed to get location`);
    }

    const imageUniform = gl.getUniformLocation(program, "image");
    if (!imageUniform) {
    }
    const imageAffineUniform = gl.getUniformLocation(program, "image_affine");
    if (!imageAffineUniform) {
      console.error(gl.getError());
      console.error(gl.getProgramInfoLog(program));
      throw Error(`Failed to get location`);
    }

    const pixelSizeUniform = gl.getUniformLocation(program, "pixelSize");
    gl.useProgram(null);

    this.draw = (
      tile: DrawTargetTile,
      camera: camera$.RadonCamera,
      image: ImageMeta,
      texture: WebGLTexture,
      position: vec2,
      setValue: (u: Endo<number>) => void
    ) => {
      tile.asDrawTarget();

      const clip2World = camera.clipWorld(tile);

      const imageAffine = image.affine;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.uniformMatrix4fv(clipWorldUniform, false, clip2World);
      gl.uniformMatrix4fv(imageAffineUniform, false, imageAffine);

      gl.uniform3f(
        pixelSizeUniform,
        image.pixelSize[0],
        image.pixelSize[1],
        image.pixelSize[2]
      );
      gl.uniform1i(imageUniform, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.disable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const pixels = new Uint8Array(1 * 1 * 4);
      gl.readPixels(
        position[0] - tile.canvasRect.left,
        -position[1] + tile.canvasRect.bottom,
        1,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels
      );
      const s = new Float32Array(pixels.buffer);
      setValue(() => s[0]!);
      gl.enable(gl.BLEND);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.useProgram(null);
    };

    this.unsubscribe = () => {
      // gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(fragment);
      gl.deleteShader(vertex);
      // gl.deleteTexture(texture);
    };
  }
}

const getSampler2DFromArrayType = (type: DataType) => {
  switch (type) {
    case "<f4":
      return "sampler2D";
    case "<i2":
      return "isampler2D";

    case "<u2":
      return "usampler2D";
    default:
      return "sampler2D";
  }
};
