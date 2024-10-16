import { vec2, vec3, vec4 } from "gl-matrix"
import { floatToIntByBit } from "./math"

export const needShape3Align = (shape: vec3) => {
  return !(
    isMultipleOfFour(shape[0]) &&
    isMultipleOfFour(shape[1]) &&
    isMultipleOfFour(shape[2])
  )
}

export function isMultipleOfFour(num: number): boolean {
  return num % 4 === 0
}

export const needShape2Align = (shape: vec2) => {
  return isMultipleOfFour(shape[0]) && isMultipleOfFour(shape[1])
}
export function uint16ToData3D(
  gl: WebGL2RenderingContext,
  data: Uint16Array,
  shape: vec3,
) {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R16UI,
    shape[0],
    shape[1],
    shape[2],
    0,
    gl.RED_INTEGER,
    gl.UNSIGNED_SHORT,

    data,
  )
  gl.bindTexture(gl.TEXTURE_3D, null)
  return texture
}

export function uint16ToData3DWithMipmap(
  gl: WebGL2RenderingContext,
  data: Uint16Array,
  shape: vec3,
) {
  const ext = gl.getExtension("EXT_color_buffer_float")
  if (!ext) {
    throw Error("need EXT_color_buffer_float")
  }
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }

  const f16DataInU16Array = new Uint16Array(data.length)
  for (let i = 0; i < f16DataInU16Array.length; i++) {
    f16DataInU16Array[i] = floatToIntByBit(data[i]!)
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAX_LEVEL, 8);
  gl.texParameteri(
    gl.TEXTURE_3D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  )
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R16F,
    shape[0],
    shape[1],
    shape[2],
    0,
    gl.RED,
    gl.HALF_FLOAT,
    f16DataInU16Array,
  )
  gl.generateMipmap(gl.TEXTURE_3D)
  gl.bindTexture(gl.TEXTURE_3D, null)
  return texture
}

export function int16ToData3DWithMipmap(
  gl: WebGL2RenderingContext,
  data: Int16Array,
  shape: vec3,
) {
  const ext = gl.getExtension("EXT_color_buffer_float")
  if (!ext) {
    throw Error("need EXT_color_buffer_float")
  }
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }

  const f16DataInU16Array = new Uint16Array(data.length)
  for (let i = 0; i < f16DataInU16Array.length; i++) {
    f16DataInU16Array[i] = floatToIntByBit(data[i]!)
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAX_LEVEL, 8);
  gl.texParameteri(
    gl.TEXTURE_3D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  )
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R16F,
    shape[0],
    shape[1],
    shape[2],
    0,
    gl.RED,
    gl.HALF_FLOAT,
    f16DataInU16Array,
  )
  gl.generateMipmap(gl.TEXTURE_3D)
  gl.bindTexture(gl.TEXTURE_3D, null)
  return texture
}

export function uint16ToData2D(
  gl: WebGL2RenderingContext,
  data: Uint16Array,
  shape: vec2,
) {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }

  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  if (needShape2Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R16UI,
    shape[0],
    shape[1],
    0,
    gl.RED_INTEGER,
    gl.UNSIGNED_SHORT,
    data,
  )
  gl.bindTexture(gl.TEXTURE_2D, null)
  // gl.generateMipmap(gl.TEXTURE_2D)
  return texture
}

export function uint16ToData2DWithMipmap(
  gl: WebGL2RenderingContext,
  data: Uint16Array,
  shape: vec2,
) {
  const ext = gl.getExtension("EXT_color_buffer_float")
  if (!ext) {
    throw Error("need EXT_color_buffer_float")
  }
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }

  const f16DataInU16Array = new Uint16Array(data.length)
  for (let i = 0; i < f16DataInU16Array.length; i++) {
    f16DataInU16Array[i] = floatToIntByBit(data[i]!)
  }

  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  )
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  if (needShape2Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R16F,
    shape[0],
    shape[1],
    0,
    gl.RED,
    gl.HALF_FLOAT,
    f16DataInU16Array,
  )
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.bindTexture(gl.TEXTURE_2D, null)
  return texture
}

export function int16ToData2DWithMipmap(
  gl: WebGL2RenderingContext,
  data: Int16Array,
  shape: vec2,
) {
  const ext = gl.getExtension("EXT_color_buffer_float")
  if (!ext) {
    throw Error("need EXT_color_buffer_float")
  }
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }
  const f16DataInU16Array = new Uint16Array(data.length)
  for (let i = 0; i < f16DataInU16Array.length; i++) {
    f16DataInU16Array[i] = floatToIntByBit(data[i]!)
  }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  )
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  if (needShape2Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R16F,
    shape[0],
    shape[1],
    0,
    gl.RED,
    gl.HALF_FLOAT,
    f16DataInU16Array,
  )
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.bindTexture(gl.TEXTURE_2D, null)
  return texture
}

export function uint8RGBAToTexture2D(
  gl: WebGL2RenderingContext,
  data: Uint8Array,
  shape: vec2,
): WebGLTexture {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
  }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  if (needShape2Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    shape[0],
    shape[1],
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    data,
  )
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.bindTexture(gl.TEXTURE_2D, null)
  return texture
}

export function uint8RGBAImageToTexture2D(
  gl: WebGL2RenderingContext,
  image: HTMLImageElement,
): WebGLTexture {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
  }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.bindTexture(gl.TEXTURE_2D, null)
  return texture
}

export function int16ToData3D(
  gl: WebGL2RenderingContext,
  data: Int16Array,
  shape: vec3,
) {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R16I,
    shape[0],
    shape[1],
    shape[2],
    0,
    gl.RED_INTEGER,
    gl.SHORT,
    data,
  )
  gl.bindTexture(gl.TEXTURE_3D, null)
  return texture
}
export function int16ToData2D(
  gl: WebGL2RenderingContext,
  data: Int16Array,
  shape: vec2,
) {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }
  console.log(data, shape)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  if (needShape2Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R16I,
    shape[0],
    shape[1],
    0,
    gl.RED_INTEGER,
    gl.SHORT,
    data,
  )
  gl.bindTexture(gl.TEXTURE_2D, null)
  return texture
}
export function singlePixelUint8RGBATexture2D(
  gl: WebGL2RenderingContext,
  color: vec4,
): WebGLTexture {
  return uint8RGBAToTexture2D(
    gl,
    new Uint8Array([color[0], color[1], color[2], color[2]]),
    vec2.fromValues(1, 1),
  )
}

export function float32ToData3D(
  gl: WebGL2RenderingContext,
  data: Float32Array,
  shape: vec3,
) {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }
  gl.bindTexture(gl.TEXTURE_3D, texture)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)

  gl.getExtension("OES_texture_float_linear")
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)

  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }

  // 生成纹理图像
  const level = 0
  const internalFormat = gl.R32F
  const width = shape[0]
  const height = shape[1]
  const depth = shape[2]
  const border = 0
  const format = gl.RED
  const type = gl.FLOAT

  gl.texImage3D(
    gl.TEXTURE_3D,
    level,
    internalFormat,
    width,
    height,
    depth,
    border,
    format,
    type,
    data,
  )
  gl.bindTexture(gl.TEXTURE_3D, null)
  return texture
}
export function float32ToData2D(
  gl: WebGL2RenderingContext,
  data: Float32Array,
  shape: vec2,
) {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }

  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  if (needShape2Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R32F,
    shape[0],
    shape[1],
    0,
    gl.RED,
    gl.FLOAT,
    data,
  )
  gl.bindTexture(gl.TEXTURE_2D, null)
  return texture
}

export const uint16ToFloat32 = (int16Array: Uint16Array) => {
  const float32Array = new Float32Array(int16Array.length).fill(0)
  for (let i = 0; i < int16Array.length; i++) {
    float32Array[i] = int16Array[i]!
  }
  return float32Array
}
export function uint16Tofloat32Data3D(
  gl: WebGL2RenderingContext,
  data: Uint16Array,
  shape: vec3,
) {
  const texture = gl.createTexture()
  if (!texture) {
    console.error("failed to create texutre")
    return null

    // return;
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)

  gl.getExtension("OES_texture_float_linear")
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)

  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }

  // 生成纹理图像
  const level = 0
  const internalFormat = gl.R32F // 内部格式为16位浮点数
  const width = shape[0]
  const height = shape[1]
  const depth = shape[2]
  const border = 0
  const format = gl.RED
  const type = gl.FLOAT

  gl.texImage3D(
    gl.TEXTURE_3D,
    level,
    internalFormat,
    width,
    height,
    depth,
    border,
    format,
    type,
    uint16ToFloat32(data),
  )
  gl.bindTexture(gl.TEXTURE_3D, null)

  return texture
}

export const int16ToFloat32 = (int16Array: Int16Array) => {
  const float32Array = new Float32Array(int16Array.length).fill(0)
  for (let i = 0; i < int16Array.length; i++) {
    float32Array[i] = int16Array[i]!
  }
  return float32Array
}
export function int16Tofloat32Data3D(
  gl: WebGL2RenderingContext,
  data: Int16Array,
  shape: vec3,
) {
  const texture = gl.createTexture()
  if (!texture) {
    console.error("failed to create texutre")
    return null

    // return;
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)

  gl.getExtension("OES_texture_float_linear")
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)

  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }

  // 生成纹理图像
  const level = 0
  const internalFormat = gl.R32F // 内部格式为16位浮点数
  const width = shape[0]
  const height = shape[1]
  const depth = shape[2]
  const border = 0
  const format = gl.RED
  const type = gl.FLOAT

  gl.texImage3D(
    gl.TEXTURE_3D,
    level,
    internalFormat,
    width,
    height,
    depth,
    border,
    format,
    type,
    int16ToFloat32(data),
  )

  gl.bindTexture(gl.TEXTURE_3D, null)

  return texture
}
