import { DrawTargetTile } from "@chongming/imagew"
import { SampleCamera } from "@chongming/imagew/dist/camera"
import { mat4, vec2, vec3 } from "gl-matrix"

// 目前的图像类型
// 1. CT:
//   a. 平片1x850x（扫描长度/步长）
//   b. 断层 n*n*层数
// 2. PET:
//   a. 断层 n*n*层数
// 3. SPECT:
//   a. 平片64x1x64
//   b. 多张64x1x64

export type DataType = "<f4" | "<i2" | "<u2"
export type Modality = "ct" | "spect" | "pet"
export type OrderType = "single" | "tomo" | "multi"
export type OrderNumber = 1 | 2 | 0
export interface ImageOrder {
  modality: Modality
  orderType: OrderType
  orderNumber: OrderNumber
}

export const order3DNumbers: [0, 1, 2] = [0, 1, 2]
export const orderNumberToOther = (orderNumber: OrderNumber) =>
  order3DNumbers.filter((x) => x != orderNumber)

export type ImageDimension = "2d" | "3d"

export interface ImageWindow {
  min: number
  max: number
}
export enum OutsideBodyValue {
  OutSideBodyCtvalue = "1000.0",
  OutSideBodyPetvalue = "0.0",
}
export interface ImageMeta {
  shape: vec3
  pixelSize: vec3
  affine: mat4
  dataType: DataType
  minMax: ImageWindow
}
export interface TileTransform {
  clipClient: mat4
  clipWorld: mat4
  clientClip: mat4
  worldClip: mat4
  worldClient: mat4
  clientWorld: mat4
  tile: DrawTargetTile
}
// export const initialTileTransform = (): TileTransform => ({
//   clipClient: mat4.create(),
//   clipWorld: mat4.create(),
//   clientClip: mat4.create(),
//   worldClip: mat4.create(),
//   worldClient: mat4.create(),
//   clientWorld: mat4.create(),
//   tile: undefined,
// })

export const initialMeta: ImageMeta = {
  shape: vec3.create(),
  pixelSize: vec3.create(),
  affine: mat4.create(),
  dataType: "<i2",
  minMax: { min: 0, max: 300 },
}

export interface ImageState {
  meta: ImageMeta
  buffer: ArrayBuffer
  modality: Modality
}

export interface TileEnableOptions {
  showFov?: boolean
  showMask?: boolean
  showRoi?: boolean

  editFov?: boolean
  editMask?: boolean
  editRoi?: boolean

  cornerInfo?: boolean
  cameraModify?: boolean
  composition?: boolean

  qa?: boolean
  backwardsScan?: boolean
  inverseCamera?: boolean
}

export interface CommandHistoryState {
  moveCamera?: {
    go: (c: SampleCamera) => SampleCamera
    back: (c: SampleCamera) => SampleCamera
  }
  editRoiRegion?: {
    go: (r: Int16Array) => Int16Array
    back: (r: Int16Array) => Int16Array
  }
}

export type UndoRedoState = "none" | "redo" | "undo"

export type Tuple2<T> = [T, T]
export type Tuple3<T> = [T, T, T]
export type Tuple4<T> = [T, T, T, T]
export type Tuple5<T> = [T, T, T, T, T]
export type Tuple23<T> = [
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
]
