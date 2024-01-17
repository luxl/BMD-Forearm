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




  void main() {

    vec3 worldCoord = (clip_world * vec4(local_coord.xyz,1.0)).xyz;
    vec3 texcoords = (inverse(image_affine) * vec4(worldCoord,1.0)).xyz + 0.5;
    vec3 tileCoord = (inverse(tile_affine) * vec4(worldCoord,1.0)).xyz + 0.5;

    float rValue = 0.0;
    if(texcoords.x>=0.0 && texcoords.y>=0.0 &&texcoords.z>=0.0
      && texcoords.x<=1.0 && texcoords.y<=1.0 &&texcoords.z<=1.0)  {

        vec2 uv = texcoords.xz;
        vec2 uvStep = uv / gl_FragCoord.xy;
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
  ) => void = () => {}
  unsubscribe: () => void = () => {}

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
      console.error(`Failed to create vertex shader`)
      return
      throw new Error(`Failed to create vertex shader`)
    }
    gl.shaderSource(vertex, vertexSource)
    gl.compileShader(vertex)
    if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
      console.error(
        `Failed to compile vertex shader` + gl.getShaderInfoLog(vertex),
      )
      return
      throw new Error(`Failed to compile vertex shader`)
    }

    const fragment = gl.createShader(gl.FRAGMENT_SHADER)

    if (!fragment) {
      console.error(`Failed to create fragment shader`)
      return
      throw new Error(`Failed to create fragment shader`)
    }
    gl.shaderSource(
      fragment,
      fragmentSource(getSamplerFromArrayType(dataType), outsideBodyValue),
      // fragmentSource2,
    )
    gl.compileShader(fragment)
    if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
      console.error(
        `Failed to compile fragment shader` + gl.getShaderInfoLog(fragment),
      )
      return
      throw new Error(`Failed to compile fragment shader`)
    }

    // program
    const program = gl.createProgram()
    if (!program) {
      console.error(`Failed to create program`)
      return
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
      console.error(
        new WebGL2ProgramLinkError(gl.getProgramInfoLog(program)).message,
      )
      return
      // throw new WebGL2ProgramLinkError(gl.getProgramInfoLog(program))
    }

    gl.useProgram(program)

    // vertices buffer
    const positionBuffer = gl.createBuffer()
    if (!positionBuffer) {
      console.error(`Failed to create buffer`)
      return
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
