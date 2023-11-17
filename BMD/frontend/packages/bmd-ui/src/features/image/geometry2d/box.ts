import { mat3, mat4, vec2 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { isInRange } from "./utils"
import { fcompose } from "@chongming/fp"

export class BoxCenterSize {
  constructor(
    public readonly center: vec2,
    public readonly size: vec2,
    public readonly modelMatrix: mat3 = mat3.create(),
  ) {}
}

export class BoxLRTB {
  constructor(
    public readonly left: number,
    public readonly right: number,
    public readonly top: number,
    public readonly bottom: number,
    public readonly modelMatrix: mat3 = mat3.create(),
  ) {}
}

export class BoxDiagonal {
  constructor(
    public readonly leftTop: vec2,
    public readonly rightBottom: vec2,
    public readonly modelMatrix: mat3 = mat3.create(),
  ) {}
}

export type Box = BoxCenterSize | BoxLRTB | BoxDiagonal

export const modifyBoxModelMatrix =
  (modify: (m: mat3) => mat3) =>
  (b: Box): Box => {
    const result = boxToCenterSize(b)
    return new BoxCenterSize(result.center, result.size, modify(b.modelMatrix))
  }
export const boxCenterSizeToLRTB = (cs: BoxCenterSize): BoxLRTB =>
  new BoxLRTB(
    cs.center[0] - cs.size[0] * 0.5,
    cs.center[0] + cs.size[0] * 0.5,
    cs.center[1] - cs.size[1] * 0.5,
    cs.center[1] + cs.size[1] * 0.5,
    cs.modelMatrix,
  )
export const boxLRTBToCenterSize = (lftb: BoxLRTB): BoxCenterSize =>
  new BoxCenterSize(
    vec2.fromValues(
      (lftb.left + lftb.right) * 0.5,
      (lftb.top + lftb.bottom) * 0.5,
    ),
    vec2.fromValues(lftb.right - lftb.left, lftb.bottom - lftb.top),
    lftb.modelMatrix,
  )
export const boxDiagonalToLRTB = (diagnal: BoxDiagonal): BoxLRTB =>
  new BoxLRTB(
    diagnal.leftTop[0],
    diagnal.rightBottom[0],
    diagnal.leftTop[1],
    diagnal.rightBottom[1],
    diagnal.modelMatrix,
  )

export const boxLRTBToDiagonal = (lftb: BoxLRTB): BoxDiagonal =>
  new BoxDiagonal(
    vec2.fromValues(lftb.left, lftb.top),
    vec2.fromValues(lftb.right, lftb.bottom),
    lftb.modelMatrix,
  )

export const boxCenterSizePoints = (
  b: BoxCenterSize,
): [vec2, vec2, vec2, vec2] =>
  [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ]
    .map((x) => vec2.fromValues(x[0]!, x[1]!))
    .map((x) =>
      vec2.add(vec2.create(), b.center, vec2.mul(vec2.create(), b.size, x)),
    )
    .map((x) => vec2.transformMat3(vec2.create(), x, b.modelMatrix)) as [
    vec2,
    vec2,
    vec2,
    vec2,
  ]
export const boxLRTBPoints = (b: BoxLRTB): [vec2, vec2, vec2, vec2] =>
  [
    vec2.fromValues(b.left, b.top),
    vec2.fromValues(b.right, b.top),
    vec2.fromValues(b.right, b.bottom),
    vec2.fromValues(b.left, b.bottom),
  ].map((x) => vec2.transformMat3(vec2.create(), x, b.modelMatrix)) as [
    vec2,
    vec2,
    vec2,
    vec2,
  ]

export const boxPoints = (b: Box): [vec2, vec2, vec2, vec2] => {
  return match(b)
    .with(P.instanceOf(BoxLRTB), boxLRTBPoints)
    .with(
      P.instanceOf(BoxCenterSize),
      fcompose(boxCenterSizeToLRTB, boxLRTBPoints),
    )
    .with(P.instanceOf(BoxDiagonal), fcompose(boxDiagonalToLRTB, boxLRTBPoints))
    .exhaustive()
}
export const onBoxLRTB = (b: BoxLRTB) => (p: vec2) => {
  const pInBox = vec2.transformMat3(
    vec2.create(),
    p,
    mat3.invert(mat3.create(), b.modelMatrix),
  )
  return (
    isInRange(b.left, b.right)(pInBox[0]) &&
    isInRange(b.bottom, b.top)(pInBox[1])
  )
}

export const onBox = (b: Box) => (p: vec2) => {
  const vertexs = boxPoints(b)
  const lines: [vec2, vec2][] = vertexs.map((v, i) =>
    match(i)
      .with(vertexs.length - 1, () => [v, vertexs[0]!] as [vec2, vec2])
      .otherwise(() => [v, vertexs[i + 1]!] as [vec2, vec2]),
  )
  const inside = lines.reduce((pre: boolean, cur: vec2[]) => {
    const a = cur[0]!
    const b = cur[1]!
    const i = isIntersect(a, b, p)
    return i ? !pre : pre
  }, false)
  return inside
}

const identity = <T>(x: T) => x
// export const onBox = (b: Box) =>
//   match(b)
//     .with(P.instanceOf(BoxLRTB), onBoxLRTB)
//     .with(P.instanceOf(BoxCenterSize), fcompose(boxCenterSizeToLRTB, onBoxLRTB))
//     .with(P.instanceOf(BoxDiagonal), fcompose(boxDiagonalToLRTB, onBoxLRTB))
//     .exhaustive();

export const boxToDiagonal = (b: Box) => {
  return match(b)
    .with(
      P.instanceOf(BoxCenterSize),
      fcompose(boxCenterSizeToLRTB, boxLRTBToDiagonal),
    )
    .with(P.instanceOf(BoxLRTB), boxLRTBToDiagonal)
    .with(P.instanceOf(BoxDiagonal), identity)
    .exhaustive()
}

export const boxToLRTB = (b: Box) => {
  return match(b)
    .with(P.instanceOf(BoxCenterSize), boxCenterSizeToLRTB)
    .with(P.instanceOf(BoxLRTB), identity)
    .with(P.instanceOf(BoxDiagonal), boxDiagonalToLRTB)
    .exhaustive()
}
export const boxToCenterSize = (b: Box) => {
  return match(b)
    .with(P.instanceOf(BoxCenterSize), identity)
    .with(P.instanceOf(BoxLRTB), boxLRTBToCenterSize)
    .with(
      P.instanceOf(BoxDiagonal),
      fcompose(boxDiagonalToLRTB, boxLRTBToCenterSize),
    )
    .exhaustive()
}

export const isIntersect = (a: vec2, b: vec2, p: vec2): boolean => {
  const epsilon = 0.000001 // 用于处理浮点数比较的精度问题
  const xi = a[0],
    yi = a[1]
  const xj = b[0],
    yj = b[1]
  // 判断点P是否在边界的左侧
  const intersect =
    yi > p[1] !== yj > p[1] &&
    (p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi ||
      Math.abs(p[0] - (((xj - xi) * (p[1] - yi)) / (yj - yi) + xi)) < epsilon ||
      Math.abs(p[0] - xi) < epsilon ||
      Math.abs(p[0] - xj) < epsilon)
  return intersect
}

export const calcRotationCenter = (p1: vec2, p2: vec2, p3: vec2, p4: vec2) => {
  return vec2.fromValues(
    (p1[0] + p2[0] + p3[0] + p4[0]) * 0.25,
    (p1[1] + p2[1] + p3[1] + p4[1]) * 0.25,
  )
}
