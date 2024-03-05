import { camera$, DrawTargetTile } from "@chongming/imagew"
import { DataType, ImageMeta, ImageWindow, OutsideBodyValue } from "../base"
import { mat4, vec2 } from "gl-matrix"
import vertexShaderSource from "./mpr-shader/vertex.vert?raw"
import fragShaderSource from "./mpr-shader/frag.frag?raw"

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
    colors: { contrast: number; brightness: number; opacity: number },
    textureDataType: DataType,
    move?: vec2,
  ) => void = () => {}
  unsubscribe: () => void = () => {}

  dataType: DataType

  constructor(gl: WebGL2RenderingContext, dataType: DataType) {
    const ext = gl.getExtension("KHR_parallel_shader_compile")
    // shaders
    this.dataType = dataType
    const vertex = gl.createShader(gl.VERTEX_SHADER)
    if (!vertex) {
      console.error(`Failed to create vertex shader`)
      return
      // throw new Error(`Failed to create vertex shader`)
    }
    gl.shaderSource(vertex, vertexShaderSource)
    gl.compileShader(vertex)
    if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(vertex))
      gl.deleteShader(vertex)
      return
      throw new Error(`Failed to compile vertex shader`)
    }

    const fragment = gl.createShader(gl.FRAGMENT_SHADER)

    if (!fragment) {
      console.error(`Failed to create fragment shader`)
      return
      // throw new Error(`Failed to create fragment shader`)
    }
    gl.shaderSource(
      fragment,
      // fragmentSource(getSamplerFromArrayType(dataType)),
      fragShaderSource,
    )
    gl.compileShader(fragment)
    if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(fragment))
      gl.deleteShader(fragment)
      console.error(`Failed to compile fragment shader`)
      return
      // throw new Error(`Failed to compile fragment shader`)
    }

    // program
    const program = gl.createProgram()
    if (!program) {
      console.error(`Failed to create program`)
      return
      // throw new Error(`Failed to create program`)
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
      console.error(`Failed to create buffer`)
      return
      // throw Error(`Failed to create buffer`)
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
    const intImageUniform = gl.getUniformLocation(program, "iImage")
    const uintImageUniform = gl.getUniformLocation(program, "uImage")
    const colormapUniform = gl.getUniformLocation(program, "colormap")

    const imageAffineUniform = gl.getUniformLocation(program, "image_affine")
    const tileAffineUnitform = gl.getUniformLocation(program, "tile_affine")
    // if (!imageAffineUniform) {
    //   console.error(gl.getError());
    //   console.error(gl.getProgramInfoLog(program));
    //   throw Error(`Failed to get location`);
    // }

    const windowUniform = gl.getUniformLocation(program, "window")

    const stepLengthUniform = gl.getUniformLocation(program, "stepLength")
    const dataTypeUniform = gl.getUniformLocation(program, "dataType")

    const opacityUniform = gl.getUniformLocation(program, "opacity")
    const contrasUniform = gl.getUniformLocation(program, "contrast")
    const brightnessUniform = gl.getUniformLocation(program, "brightness")

    const t1 = gl.createTexture()
    const t2 = gl.createTexture()

    // const texture = gl.createTexture();
    // gl.activeTexture(gl.TEXTURE0 + this.texture_id);
    // gl.bindTexture(gl.TEXTURE_3D, texture);
    // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0);

    gl.useProgram(null)

    this.draw = (
      tile: DrawTargetTile,
      camera: camera$.SampleCamera,
      image: ImageMeta,
      window: ImageWindow,
      texture: WebGLTexture,
      colormap: WebGLTexture,
      tileAffine: mat4,

      colors: { contrast: number; brightness: number; opacity: number } = {
        contrast: 1,
        brightness: 1,
        opacity: 1,
      },
      textureDataType: DataType,
      currentPoint?: vec2,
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

      // gl.uniformMatrix4fv(clipWorldUniform, false, m);
      // gl.uniformMatrix4fv(imageAffineUniform, false, m);
      gl.uniform2f(windowUniform, window.min, window.max)
      gl.uniform1f(stepLengthUniform, image.pixelSize[2])
      const dataType =
        textureDataType === "<f4" ? 0 : textureDataType === "<i2" ? 1 : 2
      // const dataType =
      //   image.dataType === "<f4" ? 0 : image.dataType === "<i2" ? 1 : 2
      // const dataType: number = 0

      gl.uniform1f(dataTypeUniform, dataType)

      gl.uniform1f(opacityUniform, colors.opacity)
      gl.uniform1f(contrasUniform, colors.contrast)
      gl.uniform1f(brightnessUniform, colors.brightness)

      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, colormap)
      gl.uniform1i(colormapUniform, 0)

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

      // const pixels = new Float32Array(4)

      // if (currentPoint) {
      //   const pixels = new Uint8Array(1 * 1 * 4)
      //   gl.readPixels(
      //     currentPoint[0] - tile.canvasRect.left,
      //     -currentPoint[1] + tile.canvasRect.bottom,
      //     1,
      //     1,
      //     gl.RGBA,
      //     // gl.FLOAT,
      //     gl.UNSIGNED_BYTE,
      //     pixels,
      //   )
      //   console.log("245", pixels)
      // }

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
