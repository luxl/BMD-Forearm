import { match } from "ts-pattern"
import {
  DataType,
  ImageMeta,
  ImageOrder,
  ImageState,
  Modality,
  TileTransform,
  order3DNumbers,
} from "./base"
import { mat4, vec2, vec3 } from "gl-matrix"
import { BmdImage, DoubleEnergyImage } from "@schema/protocol/scan-schema"
import { SampleCamera } from "@features/inkstone"
import { v2ToV3 } from "./points"
import { Fov, FovZone } from "./fov"
import { O, pipe } from "@mobily/ts-belt"
import { Drag } from "./geometry2d/drag"
import { boxToDiagonal } from "./geometry2d/box"

export const unitBytesLength = (type: DataType) => {
  switch (type) {
    case "<f4":
      return 4
    case "<i2":
    case "<u2":
      return 2
    default:
      return 2
  }
}
export const dataTypeToArray = (type: DataType) => {
  return match(type)
    .with("<f4", () => Float32Array)
    .with("<i2", () => Int16Array)
    .with("<u2", () => Uint16Array)
    .exhaustive()
}
const bufferToArray = (type: DataType) => (buffer: ArrayBuffer) => {
  switch (type) {
    case "<f4":
      return new Float32Array(buffer)
    case "<i2":
      return new Int16Array(buffer)
    case "<u2":
      return new Uint16Array(buffer)
  }
}

export const bufferToImageData = (
  meta: ImageMeta,
  buffer: ArrayBuffer,
  modality: Modality,
  window: { width: number; level: number },
) => {
  // const o = tomoOrSingle(meta);
  const o = parseImageOrder(meta, modality, buffer.byteLength)
  const size = meta.shape[0] * meta.shape[2]
  // const size = o.orderNumber === 2 ? meta.shape[0] * meta.shape[1] : o.orderNumber === 1 ? meta.shape[0] * meta.shape[2] : meta.shape[1] * meta.shape[2];
  if (size * unitBytesLength(meta.dataType) !== buffer.byteLength) {
    console.error("wrong size: " + meta.shape.values())
    return new ImageData(200, 200)
  }
  const array = bufferToArray(meta.dataType)(buffer)

  const a = new Uint8ClampedArray(size * 4)
  for (let i = 0; i < size; i++) {
    const value = (((array[i]! - window.level) * 2) / window.width + 0.5) * 255
    a[i * 4] = value
    a[i * 4 + 1] = value
    a[i * 4 + 2] = value
    a[i * 4 + 3] = value
  }
  return new ImageData(a, meta.shape[0], meta.shape[2])
}

export const parseImageOrder = (
  meta: ImageMeta,
  modality: Modality,
  bufferBytesLength: number,
): ImageOrder => {
  const one = order3DNumbers.find((x) => meta.shape[x] === 1)

  switch (modality) {
    case "ct":
      return one
        ? { modality, orderType: "single", orderNumber: one }
        : { modality, orderType: "tomo", orderNumber: 2 }
    case "pet":
      return { modality, orderType: "tomo", orderNumber: 2 }
    case "spect":
      const l = bufferBytesLength / unitBytesLength(meta.dataType)
      const n = l / (meta.shape[0] * meta.shape[1] * meta.shape[2])

      return {
        modality,
        orderType: n >= 2 ? "multi" : "single",
        orderNumber: 1,
      }
    default:
      return { modality, orderType: "tomo", orderNumber: 0 }
  }
}

export const tomoOrSingle = (m: ImageMeta): ImageOrder => {
  const one = order3DNumbers.find((x) => m.shape[x] === 1)
  return one
    ? { orderType: "single", orderNumber: one, modality: "spect" }
    : {
        orderType: "tomo",
        modality: "spect",
        orderNumber:
          m.shape[0] === m.shape[1] ? 2 : m.shape[0] === m.shape[2] ? 1 : 0,
      }
}
const parseThumbDataBytes = (m: ImageMeta) => {
  const perPageBytes = m.shape[0] * m.shape[2] * unitBytesLength(m.dataType)
  const pageNumber = Math.floor(m.shape[1] / 2)
  return {
    start: perPageBytes * pageNumber,
    end: perPageBytes * (pageNumber + 1) - 1,
  }
}

export const parseThumbDataBytes2 = (
  m: ImageMeta,
  b: ArrayBuffer,
  modality: Modality,
) => {
  // const o = tomoOrSingle(m);
  const o = parseImageOrder(m, modality, b.byteLength)
  if (o.orderType === "tomo") {
    const perPageBytes =
      order3DNumbers
        .filter((x) => x !== o.orderNumber)
        .reduce((pre: number, cur: 0 | 2 | 1) => pre * m.shape[cur], 1) *
      unitBytesLength(m.dataType)
    const pageNumber = Math.floor(m.shape[1] / 2)
    return {
      start: perPageBytes * pageNumber,
      end: perPageBytes * (pageNumber + 1),
    }
  } else {
    const perPageBytes =
      m.shape[0] * m.shape[1] * m.shape[2] * unitBytesLength(m.dataType)
    const pageNumber = Math.floor(b.byteLength / perPageBytes / 2)
    return {
      start: perPageBytes * pageNumber,
      end: perPageBytes * (pageNumber + 1),
    }
  }
}

// export const parseThumbDataBytesStartEnd = (
//   meta: ImageMeta,
//   modality: Modality,
//   bufferBytesLength: number
// ) => {
//   const order = parseImageOrder(meta, modality, bufferBytesLength);
//   return match([order?.orderType])
//     .with(["tomo"], () => {
//       const perPageBytes =
//         order3DNumbers
//           .filter((x) => x !== order.orderNumber)
//           .reduce((pre: number, cur: 0 | 2 | 1) => pre * meta.shape[cur], 1) *
//         unitBytesLength(meta.dataType);
//       const pageNumber = Math.floor(meta.shape[1] / 2);
//       return {
//         start: perPageBytes * pageNumber,
//         end: perPageBytes * (pageNumber + 1),
//       };
//     })
//     .with(["multi"], () => {})
//     .otherwise(() => ({}));
// };
export interface ImageMetaResponse {
  // completeThisInterface: unknown;
  data_type: DataType
  m11: number
  m12: number
  m13: number
  m14: number
  m21: number
  m22: number
  m23: number
  m24: number
  m31: number
  m32: number
  m33: number
  m34: number
  m41: number
  m42: number
  m43: number
  m44: number
  shape_x: number
  shape_y: number
  shape_z: number
  pixel_size_x: number | null | undefined
  pixel_size_y: number | null | undefined
  pixel_size_z: number | null | undefined
}
export const tempImageMetaResponse = (): ImageMetaResponse => ({
  // completeThisInterface: unknown;
  data_type: "<i2",
  m11: 1,
  m12: 0,
  m13: 0,
  m14: 1,
  m21: 0,
  m22: 1,
  m23: 0,
  m24: 1,
  m31: 0,
  m32: 0,
  m33: 1,
  m34: 1,
  m41: 0,
  m42: 0,
  m43: 0,
  m44: 1,
  shape_x: 1,
  shape_y: 1,
  shape_z: 1,
  pixel_size_y: 1,
  pixel_size_z: 1,
  pixel_size_x: 1,
})
export function parseImageMeta(response: ImageMetaResponse): ImageMeta {
  const affine = mat4.fromValues(
    response.m11,
    response.m21,
    response.m31,
    response.m41,
    response.m12,
    response.m22,
    response.m32,
    response.m42,
    response.m13,
    response.m23,
    response.m33,
    response.m43,
    response.m14,
    response.m24,
    response.m34,
    response.m44,
  )

  const shape = vec3.fromValues(
    response.shape_x,
    response.shape_y,
    response.shape_z,
  )
  const sizeMin = vec3.fromValues(0.5, 0.5, 0.5)
  vec3.transformMat4(sizeMin, sizeMin, affine)
  const sizeMax = vec3.fromValues(-0.5, -0.5, -0.5)
  vec3.transformMat4(sizeMax, sizeMax, affine)
  const size = vec3.create()
  vec3.sub(size, sizeMax, sizeMin)
  const pixelSize = vec3.create()
  vec3.divide(pixelSize, size, shape)
  if (response.pixel_size_x && response.pixel_size_y && response.pixel_size_z) {
    vec3.set(
      pixelSize,
      response.pixel_size_x,
      response.pixel_size_y,
      response.pixel_size_z,
    )
  }
  const minMax = { min: 0, max: 300 }
  const result: ImageMeta = {
    shape,
    pixelSize,
    affine,
    dataType: response.data_type,
    minMax,
  }

  return result
}

export const makeArray = (
  x: number = 10,
  y: number = 10,
  z: number = 100,
  filter: "linear" | "random" | "customize" | "zero" = "linear",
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
          case "zero":
            array[x * y * k + j * x + i] = 0
        }
      }
    }
  }
  return array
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
export const mockAffineM4 = (size: vec3, center: vec3) => {
  const r = mat4.create()
  mat4.fromTranslation(r, center)
  mat4.scale(r, r, size)
  return r
}
export function tempImage(dataType: DataType = "<f4"): {
  imageMeta: ImageMeta
  data: Int16Array | Uint16Array | Float32Array
} {
  const shape = vec3.fromValues(300, 1, 300)
  const pixelSize = vec3.fromValues(1, 1, 1)
  const affine = mockAffineM4(
    vec3.fromValues(300, 1, 300),
    vec3.fromValues(0, 150, 0),
  )

  const data = makeArray(
    300,
    300,
    1,
    "linear",
    getArrayConstructorFromArrayType(dataType),
  )
  const minMax = { min: 0, max: 1000 }
  return { imageMeta: { pixelSize, shape, affine, dataType, minMax }, data }
}

export function repeatN<T>(n: number, f: () => T): T[] {
  const r: T[] = []
  for (let i = 0; i < n; i++) {
    r.push(f())
  }
  return r
}

const unitScanLength = 63.464 // 探测器的物理尺寸，每次扫描出图的长度
export const roundScanLength = (
  s: number,
  unitLength: number = unitScanLength,
) => {
  return Math.ceil(s / unitLength) * unitLength
}

export const tileAffineByScanLength = (meta: ImageMeta, scanLength: number) => {
  // console.log("meta", meta)
  const m = meta

  const center = mat4.getTranslation(vec3.create(), m.affine)
  const size = mat4.getScaling(vec3.create(), m.affine)
  const length = roundScanLength(scanLength)

  const centerZ = center[2] - size[2] * 0.5 + length * 0.5
  const sizeZ = length
  const translation = vec3.fromValues(center[0], center[1], centerZ)
  const scale = vec3.fromValues(size[0], size[1], sizeZ)

  const affine = mat4.fromRotationTranslationScale(
    mat4.create(),
    mat4.create(),
    translation,
    scale,
  )
  return affine
}

const parseToImageMeta = (d: BmdImage): ImageMeta => {
  const response = d.ImageMeta
  const shape = vec3.fromValues(
    response.Shape.X,
    response.Shape.Y,
    response.Shape.Z,
  )

  const affine = mat4.fromValues(
    response.Affine.M11,
    response.Affine.M21,
    response.Affine.M31,
    response.Affine.M41,
    response.Affine.M12,
    response.Affine.M22,
    response.Affine.M32,
    response.Affine.M42,
    response.Affine.M13,
    response.Affine.M23,
    response.Affine.M33,
    // 320,
    response.Affine.M43,
    response.Affine.M14,
    response.Affine.M24,
    response.Affine.M34,
    response.Affine.M44,
  )
  const sizeMin = vec3.fromValues(0.5, 0.5, 0.5)
  vec3.transformMat4(sizeMin, sizeMin, affine)
  const sizeMax = vec3.fromValues(-0.5, -0.5, -0.5)
  vec3.transformMat4(sizeMax, sizeMax, affine)
  const size = vec3.create()
  vec3.sub(size, sizeMax, sizeMin)
  const pixelSize = vec3.create()
  vec3.divide(pixelSize, size, shape)

  const dataType = response.Image.DataType as DataType
  // const minMax = {
  //   // min: d.ImageMinMax?.Min ? d.ImageMinMax?.Min : 0,
  //   // max: d.ImageMinMax?.Max ? d.ImageMinMax?.Max : 2,
  //   min: 0,
  //   max: 300,
  // }

  const wlToMinMax = (
    a: { WindowWidth: number; WindowLevel: number } | undefined,
  ) => {
    if (a) {
      return {
        min: a.WindowLevel - a.WindowWidth * 0.5,
        max: a.WindowLevel + a.WindowWidth * 0.5,
      }
    }
    return { min: 160 - 320 * 0.5, max: 160 + 320 * 0.5 }
  }
  const minMax = wlToMinMax(d.Window)

  return { shape, affine, pixelSize, dataType, minMax }
}

export const doubleEnergyImageToImageState = (
  d: DoubleEnergyImage,
): {
  bmd: ImageState | undefined
  composition: ImageState | undefined
  high: ImageState | undefined
  low: ImageState | undefined
} => {
  const modality = "ct"
  const bmdImageToImageState = (image: BmdImage | undefined) => {
    return image
      ? ({
          meta: parseToImageMeta(image),
          buffer: image.ImageData,
          modality,
        } as ImageState)
      : undefined
  }
  return {
    bmd: bmdImageToImageState(d.BmdImage),
    composition: bmdImageToImageState(d.CompositionImage),
    high: bmdImageToImageState(d.High),
    low: bmdImageToImageState(d.Low),
  }
}

export function isPowerOfTwo(num: number): boolean {
  // 使用位运算符 & 判断是否只有一个位是1
  // 例如，2的幂次方的二进制表示只有一个位是1，其余位都是0
  // 例如：2的幂次方：2^0 = 1, 2^1 = 2, 2^2 = 4, 2^3 = 8, ...
  // 二进制表示：1, 10, 100, 1000, ...
  // 如果 num & (num - 1) 等于0，则表示 num 是2的幂次方
  return (num & (num - 1)) === 0
}

export function isMultipleOfFour(num: number): boolean {
  return num % 4 === 0
}

export const moveCamera = ([d, t, c]: [Drag, TileTransform, SampleCamera]) => {
  const toWorld = (p: vec2) =>
    vec3.transformMat4(vec3.create(), v2ToV3(p), t.clientWorld)
  const current = toWorld(d.current)
  const last = toWorld(d.last)
  const delta = vec3.sub(vec3.create(), last, current)
  const translation = mat4.fromTranslation(mat4.create(), delta)
  const newCamera = mat4.mul(mat4.create(), translation, c.camera)
  return c.updateCameraMatrix(newCamera) as SampleCamera
}

export const scaleCamera = ([d, t, c]: [Drag, TileTransform, SampleCamera]) => {
  const delta = d.current[0] - d.last[0]
  const scaleDelta = 1 + (Math.abs(delta) > delta ? 0.01 : -0.01)
  const translation = mat4.fromTranslation(
    mat4.create(),
    mat4.getTranslation(vec3.create(), c.camera),
  )
  const translationInverse = mat4.invert(mat4.create(), translation)
  const size = mat4.getScaling(vec3.create(), c.camera)
  const scale = mat4.fromScaling(
    mat4.create(),
    vec3.fromValues(size[0], size[1], 1),
  )
  const scaleInverse = mat4.invert(mat4.create(), scale)

  const newSize = vec3.mul(
    vec3.create(),
    size,
    vec3.fromValues(scaleDelta, scaleDelta, 1),
  )

  const newScale = mat4.fromScaling(mat4.create(), newSize)

  const rotation = mat4.create()
  mat4.mul(rotation, c.camera, scaleInverse)
  mat4.mul(rotation, translationInverse, rotation)

  const mousePositionClient = vec3.fromValues(d.origin[0], d.origin[1], 0)

  const clientClip = t.clientClip
  // todo:
  const clipPosition = vec3.create()
  vec3.transformMat4(clipPosition, mousePositionClient, clientClip)

  const relativePoint = vec3.create()
  const p = mat4.create()
  mat4.mul(p, c.view, t.clipWorld)

  vec3.transformMat4(relativePoint, clipPosition, p)

  const dx =
    (relativePoint[0] * newSize[0] - relativePoint[0] * size[0]) / newSize[0]
  const dy =
    (relativePoint[1] * newSize[1] - relativePoint[1] * size[1]) / newSize[1]

  const scaleA = mat4.create()
  mat4.fromScaling(scaleA, vec3.fromValues(scaleDelta, scaleDelta, 1))

  const transMat4 = mat4.create()
  mat4.fromTranslation(transMat4, vec3.fromValues(-dx, -dy, 0))

  const result = mat4.create()
  mat4.mul(result, transMat4, scaleA)

  const originCamera = mat4.clone(c.camera)
  const originCameraInverse = mat4.create()
  mat4.invert(originCameraInverse, originCamera)

  const operation = mat4.create()
  mat4.mul(operation, result, originCameraInverse)
  mat4.mul(operation, originCamera, operation)

  const newCamera = mat4.create()
  mat4.mul(newCamera, operation, c.camera)

  // const toWorld = (p: vec2) =>
  //   vec3.transformMat4(vec3.create(), v2ToV3(p), t.clientWorld)
  // const current = toWorld(d.current)
  // const last = toWorld(d.last)

  // const delta = vec3.sub(vec3.create(), last, current)
  // const translation = mat4.fromTranslation(mat4.create(), delta)
  // const newCamera = mat4.mul(mat4.create(), translation, c.camera)

  return c.updateCameraMatrix(newCamera) as SampleCamera
}

export const editFov = ([f, t]: [
  { fov: Fov; zone: FovZone; isUp: boolean },
  TileTransform,
]) => {
  // console.log(f)
  const b = boxToDiagonal(f.fov.box)

  const toWorld = (p: vec2) =>
    pipe(
      p,
      (p) => vec2.transformMat3(vec2.create(), p, f.fov.modelMatix),
      (p) => vec3.transformMat4(vec3.create(), v2ToV3(p), t.clientWorld),
    )

  const lt = toWorld(b.leftTop)
  const rb = toWorld(b.rightBottom)
  const w = parseFloat(Math.abs(lt[0] - rb[0]).toFixed(1))
  const l = parseFloat(Math.abs(lt[2] - rb[2]).toFixed(1))

  return {
    fov: f.fov,
    scanSize: { scanLengthMm: l, scanWidthMm: w },
    isUp: f.isUp,
  }
}
