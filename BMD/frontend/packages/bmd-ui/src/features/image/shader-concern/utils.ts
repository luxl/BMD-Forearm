import { DataType } from "../utils"
export type Sampler = "usampler3D" | "isampler3D" | "sampler3D"
export const getSamplerFromArrayType = (type: DataType): Sampler => {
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
