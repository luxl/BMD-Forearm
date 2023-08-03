import { camera$, DrawTargetTile } from "@chongming/imagew"
import { DataType, ImageMeta, ImageWindow, OutsideBodyValue } from "./utils"
import { mat4 } from "gl-matrix"

const vertexSource = `#version 300 es
in vec4 position;

out vec4 local_coord;

void main() {
  gl_Position = position;
  local_coord = position;
}
`
type Sampler = "usampler3D" | "isampler3D" | "sampler3D"

const fragmentSource2 = `#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;

void main(){
  color = vec4(local_coord.x + 0.5,local_coord.y + 0.5,0.5,1.0);
  // color = vec4(gl_FragCoord.x / 1000.0,gl_FragCoord.y/ 1000.0,0.5,1.0);
  // color = vec4(0.0, 1.0, 0.0, 1.0);
}
`

export const fragmentSource = (
  sampler: Sampler,
  outsideBodyValue: OutsideBodyValue,
) => `#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;

const int REFINEMENT_STEPS = 4;
const int MAX_STEPS = 887;

uniform mat4 image_affine;
uniform mat4 tile_affine;
uniform mat4 clip_world;
uniform highp ${sampler} image; // need isampler/usampler
uniform highp sampler2D colormap;
uniform vec2 window;
uniform float stepLength;
// uniform vec3 pixelSize;

float sample1(vec3 p) {
  vec3 worldCoord = (clip_world * vec4(p,1.0)).xyz;
  vec3 texcoords = (inverse(image_affine) * vec4(worldCoord,1.0)).xyz + 0.5;
  if(texcoords.x>=0.0 && texcoords.y>=0.0 &&texcoords.z>=0.0
    && texcoords.x<=1.0 && texcoords.y<=1.0 &&texcoords.z<=1.0)
    {
      return vec4(texture(image,texcoords)).r;
    }
  else
    {
      return ${outsideBodyValue};
    }
}

float cast_mip(vec3 start_loc, vec3 step, int nsteps) {
  vec3 pixelSize  = vec3(0.5,0.5,0.5);
  float max_val = -1e6;
  int max_i = 100;
  vec3 loc = start_loc;
  for (int iter=0; iter<MAX_STEPS; iter++) {
    if (iter >= nsteps)
      break;

      vec4 world_coord = clip_world * vec4(loc.xyz,1.0);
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
      float val = rValue;
    // float val = sample1(loc);  
    if (val > max_val) {
      max_val = val;
      max_i = iter;
    }
    loc += step;
  }
  // vec3 iloc = start_loc + step * (float(max_i) - 0.5);
  // vec3 istep = step / float(REFINEMENT_STEPS);
  // for (int i=0; i<REFINEMENT_STEPS; i++) {
  //   max_val = max(max_val, sample1(iloc));
  //   iloc += istep;
  // }
  return max_val;

  // TODO: FIX IT
  // return sample1(start_loc);
}


  void main() {
    
    float Z_range =distance(clip_world * vec4(0.0,0.0,1.0,1.0),clip_world * vec4(0.0,0.0,-1.0,1.0));
    float step_Relative =stepLength / Z_range;
    float step_counts =( floor( 1.0 / step_Relative)) ;
    if(step_counts<1.0){
      step_counts = 1.0;
    }
 
    vec3 step_Vector = vec3(0.0,0.0,step_Relative*2.0);
    vec3 start_LocalCoord = local_coord.xyz -  step_Vector * ((step_counts-1.0) / 2.0);

    vec3 worldCoord = (clip_world * vec4(local_coord.xyz,1.0)).xyz;
    vec3 texcoords = (inverse(image_affine) * vec4(worldCoord,1.0)).xyz + 0.5;
    vec3 tileCoord = (inverse(tile_affine) * vec4(worldCoord,1.0)).xyz + 0.5;

    float rValue = 0.0;
    if(texcoords.x>=0.0 && texcoords.y>=0.0 &&texcoords.z>=0.0
      && texcoords.x<=1.0 && texcoords.y<=1.0 &&texcoords.z<=1.0)
      {
        rValue= cast_mip(start_LocalCoord,step_Vector,int(step_counts));
        float r_throughWindow = (rValue-window.x) / (window.y-window.x);
        float val = max(min(r_throughWindow,1.0),0.0);
        color = vec4(texture(colormap,vec2(val,0.5)).xyz,1.0);
      }
    else if(tileCoord.x > 0.0 && tileCoord.x< 1.0 && tileCoord.z > 0.0 && tileCoord.z < 1.0) {
        color = vec4(0.0,0.0,0.0,1.0);
    }
    else
      {
        rValue = 0.0;
        color = vec4(1.0,1.0,1.0,1.0);
      }

    
  }
`

// TODO: 从Image的数据结构中删去data字段

export class MPRImage {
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
    window: ImageWindow,
    texture: WebGLTexture,
    colormap: WebGLTexture,
    tileAffine: mat4,
  ) => void
  unsubscribe: () => void

  dataType: DataType

  constructor(
    gl: WebGL2RenderingContext,
    dataType: DataType,
    outsideBodyValue: OutsideBodyValue,
  ) {
    const ext = gl.getExtension("KHR_parallel_shader_compile")
    // shaders
    this.dataType = dataType
    const vertex = gl.createShader(gl.VERTEX_SHADER)
    if (!vertex) {
      throw new Error(`Failed to create vertex shader`)
    }
    gl.shaderSource(vertex, vertexSource)
    gl.compileShader(vertex)
    // if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
    //   console.error(gl.getShaderInfoLog(vertex))
    //   gl.deleteShader(vertex)
    //   throw new Error(`Failed to compile vertex shader`)
    // }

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
    // if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
    //   console.error(gl.getShaderInfoLog(fragment))
    //   gl.deleteShader(fragment)
    //   throw new Error(`Failed to compile fragment shader`)
    // }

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
    // if (!clipWorldUniform) {
    //   console.error(gl.getError());
    //   console.error(gl.getProgramInfoLog(program));
    //   throw Error(`Failed to get location`);
    // }

    const imageUniform = gl.getUniformLocation(program, "image")
    const colormapUniform = gl.getUniformLocation(program, "colormap")
    if (!imageUniform) {
    }
    const imageAffineUniform = gl.getUniformLocation(program, "image_affine")
    const tileAffineUnitform = gl.getUniformLocation(program, "tile_affine")
    // if (!imageAffineUniform) {
    //   console.error(gl.getError());
    //   console.error(gl.getProgramInfoLog(program));
    //   throw Error(`Failed to get location`);
    // }

    const windowUniform = gl.getUniformLocation(program, "window")

    const stepLengthUniform = gl.getUniformLocation(program, "stepLength")
    // const texture = gl.createTexture();
    // gl.activeTexture(gl.TEXTURE0 + this.texture_id);
    // gl.bindTexture(gl.TEXTURE_3D, texture);
    // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0);
    // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    gl.useProgram(null)

    this.draw = (
      tile: DrawTargetTile,
      camera: camera$.SampleCamera,
      image: ImageMeta,
      window: ImageWindow,
      texture: WebGLTexture,
      colormap: WebGLTexture,
      tileAffine: mat4,
    ) => {
      tile.asDrawTarget()
      const clip2World = camera.clipWorld(tile)

      const imageAffine = image.affine

      // if (this.image_id !== image.id) {
      //   const data = image.data;
      //   const shape = image.meta.shape;
      //   const format_type = getTextureType_format(image.meta.dataType);
      //   gl.activeTexture(gl.TEXTURE0 + this.texture_id);
      //   gl.bindTexture(gl.TEXTURE_3D, texture);
      //   gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0);
      //   gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      //   gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

      //   gl.texImage3D(
      //     gl.TEXTURE_3D,
      //     0,
      //     format_type.internalFormat,
      //     shape[0],
      //     shape[1],
      //     shape[2],
      //     0,
      //     format_type.format,
      //     format_type.type,
      //     data,
      //   );

      //   this.image_id = image.id;
      //   gl.useProgram(program);

      //   gl.uniform1i(imageUniform, 0 + this.texture_id);
      //   gl.activeTexture(gl.TEXTURE0 + this.texture_id);
      //   gl.bindTexture(gl.TEXTURE_3D, texture);

      //   gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // }

      gl.useProgram(program)
      // gl.bindVertexArray(vao);

      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer)
      gl.uniformMatrix4fv(clipWorldUniform, false, clip2World)

      gl.uniformMatrix4fv(imageAffineUniform, false, imageAffine)
      gl.uniformMatrix4fv(tileAffineUnitform, false, tileAffine)

      // gl.uniformMatrix4fv(clipWorldUniform, false, m);
      // gl.uniformMatrix4fv(imageAffineUniform, false, m);
      gl.uniform2f(windowUniform, window.min, window.max)
      gl.uniform1f(stepLengthUniform, image.pixelSize[2])

      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_3D, texture)
      gl.uniform1i(imageUniform, 0)

      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, colormap)
      gl.uniform1i(colormapUniform, 1)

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

const getSamplerFromArrayType = (type: DataType): Sampler => {
  switch (type) {
    case "<f4":
      return "sampler3D"
    case "<i2":
      return "isampler3D"
    case "<u2":
      return "usampler3D"
    default:
      return "sampler3D"
  }
}
export const getArrayConstructorFromArrayType = (type: DataType) => {
  // just 3 types work
  switch (type) {
    case "<f4":
      return (n: number) => new Float32Array(n)
    case "<i2":
      return (n: number) => new Int16Array(n)
    case "<u2":
      return (n: number) => new Uint16Array(n)
    default:
      return (n: number) => new Float32Array(n)
  }
}

export function getTextureType_formatFromDataType(type: DataType) {
  switch (type) {
    case "<f4": {
      return {
        type: WebGL2RenderingContext.R32F,
        format: WebGL2RenderingContext.RED,
        internalFormat: WebGL2RenderingContext.R32F,
      }
    }
    case "<u2": {
      // TODO:type === ArrayType.I2,something wrong

      // texture.format = RedFormat;
      // texture.type = HalfFloatType;
      // texture.internalFormat = 'R16F';

      return {
        type: WebGL2RenderingContext.UNSIGNED_SHORT,
        format: WebGL2RenderingContext.RED_INTEGER,
        internalFormat: WebGL2RenderingContext.R16UI,
      }
    }

    case "<i2": {
      return {
        type: WebGL2RenderingContext.SHORT,
        format: WebGL2RenderingContext.RED_INTEGER,
        internalFormat: WebGL2RenderingContext.R16I,
      }
    }
    default: {
      console.warn("not implement yet")
      return {
        type: WebGL2RenderingContext.R32F,
        format: WebGL2RenderingContext.RED,
        internalFormat: WebGL2RenderingContext.R32F,
      }
    }
  }
}

export const makeArray = (
  x: number = 10,
  y: number = 10,
  z: number = 100,
  filter: "linear" | "random" | "customize" = "linear",
  arrayConstructor: (n: number) => Float32Array | Int16Array | Uint16Array,
) => {
  const n = x * y * z
  let array = arrayConstructor(n)

  for (let i = 0; i < x; i++) {
    for (let j = 0; j < y; j++) {
      for (let k = 0; k < z; k++) {
        switch (filter) {
          case "linear":
            array[i + j * x + k * x * y] =
              ((Math.floor(i / 20) * 20) / x) * 400 +
              ((Math.floor(j / 20) * 20) / y) * 300 +
              (k / z) * 300
            break
          case "random":
            array[x * y * k + j * x + i] = Math.random() * 1000
            break
          case "customize":
            break
        }
      }
    }
  }
  return array
}
