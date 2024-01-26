import { mat3, mat4, vec2, vec4 } from "gl-matrix"
import { Box } from "../geometry2d/box"
import { BaseModel, GeneralZones, isOnModel } from "../geometry2d/base"
import { Drag } from "../geometry2d/drag"
import { Tuple23, Tuple2, Tuple3, Tuple5, Tuple4 } from "../base"

export const defaultColor = vec4.fromValues(0, 128, 0, 1)
export type DrawingState = "unstart" | "complete" | number

export enum EntityName {
  measureline = "measureline",
  angle = "angle",
  cobeAngle = "cobe-angle",
  roiRectangle = "roiRectangle",
  bezier = "bezier",
  arrow = "arrow",
  poly = "poly",
  text = "text",
  fov = "fov",
  pencil = "pencil",
  pen = "pen",
  none = "none",

  roiDemo = "roiDemo",
  roiLeftFemur = "roiLeftFemur",
  roiOrthostatic = "roiOrthostatic",
  roiForearm = "roiForearm",
  roiOrthopedicKnee = "roiOrthopedicKnee",
  roiOrthopedicHip = "roiOrthopedicHip",
  roiHand = "roiHand",
  roiRightFemur = "roiRightFemur",
  RoiFullBody = "roiFullBody",
  roiLateralSpine = "roiLateralSpine",
  roiWaterModel = "roiWaterModel",
}

export interface RoiDemoBase {
  name: EntityName.roiDemo
  box: Box
  point1: vec2
  point2: vec2
}
export interface RoiLeftFemurBase {
  name: EntityName.roiLeftFemur
  editableNeckHead: {
    editableFemoralNeck: {
      box: Box
    }
    editableFemoralNeckCentralLine: { point1: vec2; point2: vec2 }
    editableFemoralHeadCircle: { position: vec2; radius: number }
    modelMatrix: mat3
  }
  editableFemoralShaftCentralLine: { point1: vec2; point2: vec2 }
  upTriangle: { point1: vec2; point2: vec2; point3: vec2; point4: vec2 }
  downTriangle: { point1: vec2; point2: vec2; point3: vec2 }
  middleSquare: { point1: vec2; point2: vec2; point3: vec2; point4: vec2 }

  shownFemoralNeckCentralLine: { point1: vec2; point2: vec2 }
  shownFemoralNeckNarrowLine: { point1: vec2; point2: vec2 }
  shownFemoralNeckNarrowWholeLine: { point1: vec2; point2: vec2 }
}

export interface RoiRightFemurBase {
  name: EntityName.roiRightFemur
  editableNeckHead: {
    editableFemoralNeck: {
      box: Box
    }
    editableFemoralNeckCentralLine: { point1: vec2; point2: vec2 }
    editableFemoralHeadCircle: { position: vec2; radius: number }
    modelMatrix: mat3
  }
  editableFemoralShaftCentralLine: { point1: vec2; point2: vec2 }
  upTriangle: { point1: vec2; point2: vec2; point3: vec2; point4: vec2 }
  downTriangle: { point1: vec2; point2: vec2; point3: vec2 }
  middleSquare: { point1: vec2; point2: vec2; point3: vec2; point4: vec2 }

  shownFemoralNeckCentralLine: { point1: vec2; point2: vec2 }
  shownFemoralNeckNarrowLine: { point1: vec2; point2: vec2 }
  shownFemoralNeckNarrowWholeLine: { point1: vec2; point2: vec2 }
}

export interface RoiFullBodyBase {
  name: EntityName.RoiFullBody
  vertices: Tuple23<vec2> // 注意，顺序已经定死，下方的索引值是readOnly的，使用时会直接写出vertices的索引而非引用下方部位的索引表
  head: Tuple5<number>
  upLeftLimb: Tuple2<number>
  leftForearm: Tuple2<number>
  upRightLimb: Tuple2<number>
  rightForearm: Tuple2<number>
  leftSpine: Tuple2<number>
  rightSpine: Tuple2<number>
  leftFemur: Tuple2<number>
  rightFemur: Tuple2<number>
  upperFemur: Tuple5<number>
  leftThigh: Tuple3<number>
  rightThigh: Tuple3<number>
  middleThigh: Tuple2<number>
  morphology: Tuple4<number>
  sex: "Male" | "Female" | "Other"
}
export interface RoiOrthostaticBase {
  name: EntityName.roiOrthostatic
  spines: { point1: vec2; point2: vec2 }[]
}
export interface RoiWaterModelBase {
  name: EntityName.roiWaterModel
  spines: { point1: vec2; point2: vec2 }[]
  spineHeight: { L1: number; L2: number; L3: number; L4: number }
  boneDensity: {
    L1: {
      BMD: number
      BMC: number
      Area: number
    }
    L2: {
      BMD: number
      BMC: number
      Area: number
    }
    L3: {
      BMD: number
      BMC: number
      Area: number
    }
    L4: {
      BMD: number
      BMC: number
      Area: number
    }
  }
}

export interface RoiForearmBase {
  name: EntityName.roiForearm
  topLine: {
    point1: vec2
    point2: vec2
  }
  ud: Box
  udDividingLine: {
    point1: vec2
    point2: vec2
  }
  rect33: Box
  rect33DividingLine: {
    point1: vec2
    point2: vec2
  }
  LOR: string
}

export interface RoiOrthopedicKneeBase {
  name: EntityName.roiOrthopedicKnee
  box: Box
}
export interface RoiOrthopedicKneeBase {
  name: EntityName.roiOrthopedicKnee
  box: Box
}
export interface RoiOrthopedicHipBase {
  name: EntityName.roiOrthopedicHip
  boxes: Box[]
  enhancedGruen: vec2[]
}
export interface RoiHandBase {
  name: EntityName.roiHand
  points: vec2[]
}
export interface RoiLateralSpineBase {
  name: EntityName.roiLateralSpine
  boxes: Box[]
}
export interface FovBase {
  name: EntityName.fov
  box: Box
}

export interface PolyBase {
  name: EntityName.poly
  points: vec2[]
}
export interface TextInputBase {
  name: EntityName.text
  box: Box
  value: string
}
export interface MeasurelineBase {
  name: EntityName.measureline
  point1: vec2
  point2: vec2
}
export interface ArrowLineBase {
  name: EntityName.arrow
  point1: vec2
  point2: vec2
}
export interface AngleBase {
  name: EntityName.angle
  point1: vec2
  point2: vec2
  point3: vec2
}
export interface CobeAngleBase {
  name: EntityName.cobeAngle
  point1: vec2
  point2: vec2
  point3: vec2
  point4: vec2
}
export interface RoiBase {
  name: EntityName.roiRectangle
  // roiType: RoiType;
  box: Box
  radiansRange: { start: number; end: number }
}
export interface TextBase {
  name: EntityName.text
  center: vec2
  xLength: number
  yLength: number
  radiansRange: { start: number; end: number }
}
export interface BezierBase {
  name: EntityName.bezier
  point1: vec2
  point2: vec2
  point3: vec2
  point4: vec2
}

export type EntitylBase =
  | MeasurelineBase
  | AngleBase
  | CobeAngleBase
  | RoiBase
  | BezierBase
  | ArrowLineBase
  | TextBase
  | FovBase
  | TextInputBase
  | PolyBase
  | RoiDemoBase
  | RoiLeftFemurBase
  | RoiOrthostaticBase
  | RoiForearmBase
  | RoiOrthopedicKneeBase
  | RoiOrthopedicHipBase
  | RoiHandBase
  | RoiRightFemurBase
  | RoiFullBodyBase
  | RoiLateralSpineBase
  | RoiWaterModelBase

export type EntityOperationMode =
  | "shown"
  | "move"
  | "rotate"
  | "general"
  | "moveAll"
export interface BaseModelResult {
  model: BaseModel
  zone: GeneralZones | string
  isHiden?: boolean
  group?: string[]
  color?: vec4
}

export const rotate = (current: vec2, last: vec2, rotationPoint: vec2) => {
  const current_beam = vec2.clone(current)
  vec2.sub(current_beam, current_beam, rotationPoint)
  const last_beam = vec2.clone(last)
  vec2.sub(last_beam, last_beam, rotationPoint)
  const lastAngle = Math.atan2(-last_beam[1], -last_beam[0]) + Math.PI
  const currentAngle = Math.atan2(-current_beam[1], -current_beam[0]) + Math.PI
  const delta_angle = -(lastAngle - currentAngle)

  const rotation = mat3.fromRotation(mat3.create(), delta_angle)
  const translation = mat3.fromTranslation(
    mat3.create(),
    vec2.fromValues(-rotationPoint[0], -rotationPoint[1]),
  )

  const transInverse = mat3.invert(mat3.create(), translation)
  const affine = mat3.create()
  mat3.multiply(affine, transInverse, rotation)
  mat3.multiply(affine, affine, translation)

  return affine
}

export const projection = (target: vec2, vector: vec2) => {
  const normal = vec2.normalize(vec2.create(), target)
  const angle = vec2.angle(vector, target)
  const length = vec2.length(vector) * Math.cos(angle)
  const d = vec2.scale(vec2.create(), normal, length)
  return d
}
export abstract class Entity2d {
  constructor(
    public readonly base: EntitylBase,
    public readonly id: string,
    public readonly index = 0,
    public readonly modelMatrix: mat3 = mat3.create(),
    public readonly hovering = false,
    public readonly editing = false,
    public readonly drawing: DrawingState = 0,
    public readonly color: vec4 = vec4.fromValues(0, 128, 0, 1),
    // public readonly fixedSize: (s: number) => number = (s) => s,
  ) {}
  abstract gravitPoint(): vec2
  abstract baseModels(
    mode: EntityOperationMode,
    fixedSize: (s: number) => number,
  ): BaseModelResult[]
  // abstract hotZone(p: vec2): GeneralZones | T;

  abstract clone(): Entity2d
  abstract setOptions(o: Partial<Entity2d>): Entity2d
  abstract editOnMove(hotZone: GeneralZones | string, drag: Drag): Entity2d
  abstract drawingStates(): DrawingState[]
  abstract drawOnDown(drag: Drag): Entity2d
  abstract drawOnMove(drag: Drag): Entity2d
  abstract drawOnUp(drag: Drag): {
    entity: Entity2d
    hitCancel?: boolean
  }
  hotZone(
    p: vec2,
    mode: EntityOperationMode = "move",
    fixedSize: (s: number) => number = (s) => s,
  ): GeneralZones | string {
    const baseModels = this.baseModels(mode, fixedSize)
    const position = vec2.transformMat3(
      vec2.create(),
      p,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    const z = baseModels
      .map((m) => ({ isOn: isOnModel(m.model)(position), zone: m.zone }))
      .reduce(
        (pre: GeneralZones | string, cur) =>
          pre !== "none" ? pre : cur.isOn ? cur.zone : "none",
        "none",
      )
    return z
  }
  editOnMoveOnMove(drag: Drag): Entity2d {
    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    const last = vec2.transformMat3(
      vec2.create(),
      drag.last,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    const delta = vec2.sub(vec2.create(), current, last)
    const modelMatix = mat3.translate(mat3.create(), this.modelMatrix, delta)
    return this.setOptions({ modelMatrix: modelMatix })
  }
  editOnRotationOnMove(drag: Drag) {
    const rotationPoint = this.gravitPoint()

    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    const last = vec2.transformMat3(
      vec2.create(),
      drag.last,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    const affine = rotate(current, last, rotationPoint)

    const modelMatix = mat3.multiply(mat3.create(), this.modelMatrix, affine)
    return this.setOptions({ modelMatrix: modelMatix })
  }

  isOn(p: vec2, mode: EntityOperationMode, fixedSize: (x: number) => number) {
    return !(this.hotZone(p, mode, fixedSize) === "none")
  }
}
