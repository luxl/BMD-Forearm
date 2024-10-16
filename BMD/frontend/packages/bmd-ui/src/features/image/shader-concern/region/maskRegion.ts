import { camera$, DrawableTile } from "@features/inkstone"
import { DataType, ImageMeta, ImageWindow, OutsideBodyValue } from "../../base"
import { mat4, vec4 } from "gl-matrix"
import vertexSource from "./vertex.vert"
import fragmentSource from "./frag.frag"

// TODO: 从Image的数据结构中删去data字段

export class DrawMaskRegion {
  /**
   *  目前仅支持f4,i2,u2
   */

  /**
   *   with tile, recon camera,planeModelMatrix,recon image
   */
  draw: (
    tile: DrawableTile,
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
      fragmentSource,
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
    const intImageUniform = gl.getUniformLocation(program, "iImage")
    const uintImageUniform = gl.getUniformLocation(program, "uImage")

    const t1 = gl.createTexture()
    const t2 = gl.createTexture()

    const imageAffineUniform = gl.getUniformLocation(program, "image_affine")

    const tileAffineUnitform = gl.getUniformLocation(program, "tile_affine")
    const color1Uniform = gl.getUniformLocation(program, "color1")
    const regionValueUniform = gl.getUniformLocation(program, "region_value")
    const shownEdgeUniform = gl.getUniformLocation(program, "showEdge")
    const shownRegionUniform = gl.getUniformLocation(program, "showRegion")

    const dataTypeUniform = gl.getUniformLocation(program, "dataType")

    gl.useProgram(null)

    this.draw = (
      tile: DrawableTile,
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
      const dataType =
        image.dataType === "<f4" ? 0 : image.dataType === "<i2" ? 1 : 2
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer)
      gl.uniformMatrix4fv(clipWorldUniform, false, clip2World)

      gl.uniformMatrix4fv(imageAffineUniform, false, imageAffine)
      gl.uniformMatrix4fv(tileAffineUnitform, false, tileAffine)
      gl.uniform4fv(color1Uniform, color1)
      gl.uniform1f(regionValueUniform, regionValue)
      gl.uniform1f(shownEdgeUniform, showEdge ? 1.0 : 0.0)
      gl.uniform1f(shownRegionUniform, showRegion ? 1.0 : 0.0)
      gl.uniform1f(dataTypeUniform, dataType)

      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_3D, texture)

      gl.uniform1i(
        dataType === 0
          ? imageUniform
          : dataType === 1
            ? intImageUniform
            : uintImageUniform,
        1,
      )

      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_3D, t1)

      gl.uniform1i(dataType === 1 ? imageUniform : intImageUniform, 2)

      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_3D, t2)

      gl.uniform1i(dataType === 2 ? imageUniform : uintImageUniform, 3)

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
