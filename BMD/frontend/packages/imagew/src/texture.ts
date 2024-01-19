import { vec2, vec3, vec4 } from "gl-matrix"

export function isMultipleOfFour(num: number): boolean {
  return num % 4 === 0
}

export const needShape3Align = (shape: vec3) => {
  return !(
    isMultipleOfFour(shape[0]) &&
    isMultipleOfFour(shape[1]) &&
    isMultipleOfFour(shape[2])
  )
}
export const needShape2Align = (shape: vec2) => {
  return isMultipleOfFour(shape[0]) && isMultipleOfFour(shape[1])
}

export const int16ToFloat32 = (int16Array: Int16Array) => {
  const float32Array = new Float32Array(int16Array.length).fill(0)
  for (let i = 0; i < int16Array.length; i++) {
    float32Array[i] = int16Array[i]!
  }
  return float32Array
}

export const uint16ToFloat32 = (int16Array: Uint16Array) => {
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

    throw Error("failed to create texutre")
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

  // gl.texImage3D(
  //   gl.TEXTURE_3D,
  //   0,
  //   gl.R16I,
  //   shape[0],
  //   shape[1],
  //   shape[2],
  //   0,
  //   gl.RED_INTEGER,
  //   gl.SHORT,
  //   data,
  // )
  // gl.generateMipmap(gl.TEXTURE_3D);

  gl.bindTexture(gl.TEXTURE_3D, null)

  return texture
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

    throw Error("failed to create texutre")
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

  // gl.texImage3D(
  //   gl.TEXTURE_3D,
  //   0,
  //   gl.R16I,
  //   shape[0],
  //   shape[1],
  //   shape[2],
  //   0,
  //   gl.RED_INTEGER,
  //   gl.SHORT,
  //   data,
  // )
  // gl.generateMipmap(gl.TEXTURE_3D);

  gl.bindTexture(gl.TEXTURE_3D, null)

  return texture
}

export function uint16ToData3D(
  gl: WebGL2RenderingContext,
  data: Uint16Array,
  shape: vec3,
) {
  const texture = gl.createTexture()
  if (!texture) {
    console.error("failed to create texutre")
    return null
    throw Error("failed to create texutre")
    // return;
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)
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
    console.error("need EXT_color_buffer_float")
    return null
    throw Error("need EXT_color_buffer_float")
  }
  const texture = gl.createTexture()
  if (!texture) {
    console.error("failed to create texutre")
    return null
    throw Error("failed to create texutre")
    // return;
  }

  const f16DataInU16Array = new Uint16Array(data.length)
  for (let i = 0; i < f16DataInU16Array.length; i++) {
    f16DataInU16Array[i] = toHalf(data[i]!)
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
    console.error("need EXT_color_buffer_float")
    return null
    throw Error("need EXT_color_buffer_float")
  }
  const texture = gl.createTexture()
  if (!texture) {
    console.error("failed to create texutre")
    return null
    throw Error("failed to create texutre")
    // return;
  }

  const f16DataInU16Array = new Uint16Array(data.length)
  for (let i = 0; i < f16DataInU16Array.length; i++) {
    f16DataInU16Array[i] = toHalf(data[i]!)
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
    console.error("failed to create texutre")
    return null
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
    console.error("need EXT_color_buffer_float")
    return null
    throw Error("need EXT_color_buffer_float")
  }
  const texture = gl.createTexture()
  if (!texture) {
    console.error("failed to create texutre")
    return null
    throw Error("failed to create texutre")
    // return;
  }

  const f16DataInU16Array = new Uint16Array(data.length)
  for (let i = 0; i < f16DataInU16Array.length; i++) {
    f16DataInU16Array[i] = toHalf(data[i]!)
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
    console.error("need EXT_color_buffer_float")
    return null
    throw Error("need EXT_color_buffer_float")
  }
  const texture = gl.createTexture()
  if (!texture) {
    console.error("failed to create texutre")
    return null
    throw Error("failed to create texutre")
    // return;
  }
  const f16DataInU16Array = new Uint16Array(data.length)
  for (let i = 0; i < f16DataInU16Array.length; i++) {
    f16DataInU16Array[i] = toHalf(data[i]!)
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
): WebGLTexture | null {
  const texture = gl.createTexture()
  if (!texture) {
    console.error("failed to create texutre")
    return null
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
): WebGLTexture | null {
  const texture = gl.createTexture()
  if (!texture) {
    return null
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
    console.error("failed to create texutre")
    return null
    throw Error("failed to create texutre")
    // return;
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)

  // gl.getExtension("OES_texture_float_linear")
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)

  // gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)

  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }

  // 生成纹理图像
  const level = 0
  const internalFormat = gl.R16I // 表示纹理内部格式为16位整数
  const width = shape[0]
  const height = shape[1]
  const depth = shape[2]
  const border = 0
  const format = gl.RED_INTEGER
  const type = gl.SHORT // 表示纹理数据类型为16位整数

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

  // gl.texImage3D(
  //   gl.TEXTURE_3D,
  //   0,
  //   gl.R16I,
  //   shape[0],
  //   shape[1],
  //   shape[2],
  //   0,
  //   gl.RED_INTEGER,
  //   gl.SHORT,
  //   data,
  // )
  // gl.generateMipmap(gl.TEXTURE_3D);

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
    console.error("failed to create texutre")
    return null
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
): WebGLTexture | null {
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
    console.error("failed to create texutre")
    return null

    throw Error("failed to create texutre")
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
    console.error("failed to create texutre")
    return null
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

export const toHalf = (function () {
  const floatView = new Float32Array(1)
  const int32View = new Int32Array(floatView.buffer)

  /* This method is faster than the OpenEXR implementation (very often
   * used, eg. in Ogre), with the additional benefit of rounding, inspired
   * by James Tursa?s half-precision code. */
  return function toHalf(val: number) {
    floatView[0] = val
    var x = int32View[0]!

    var bits = (x >> 16) & 0x8000 /* Get the sign */
    var m = (x >> 12) & 0x07ff /* Keep one extra bit for rounding */
    var e = (x >> 23) & 0xff /* Using int is faster here */

    /* If zero, or denormal, or exponent underflows too much for a denormal
     * half, return signed zero. */
    if (e < 103) {
      return bits
    }

    /* If NaN, return NaN. If Inf or exponent overflow, return Inf. */
    if (e > 142) {
      bits |= 0x7c00
      /* If exponent was 0xff and one mantissa bit was set, it means NaN,
       * not Inf, so make sure we set one mantissa bit too. */
      bits |= (e == 255 ? 0 : 1) && x & 0x007fffff
      return bits
    }

    /* If exponent underflows but not too much, return a denormal */
    if (e < 113) {
      m |= 0x0800
      /* Extra rounding may overflow and set mantissa to 0 and exponent
       * to 1, which is OK. */
      bits |= (m >> (114 - e)) + ((m >> (113 - e)) & 1)
      return bits
    }

    bits |= ((e - 112) << 10) | (m >> 1)
    /* Extra rounding. An overflow will set mantissa to 0 and increment
     * the exponent, which is OK. */
    bits += m & 1
    return bits
  }
})()
