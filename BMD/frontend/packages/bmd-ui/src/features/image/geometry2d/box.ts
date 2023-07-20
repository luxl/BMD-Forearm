import { vec2 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { isInRange } from "./utils"
import { fcompose } from "@chongming/fp"

export class BoxCenterSize {
  constructor(
    public readonly center: vec2,
    public readonly size: vec2,
  ) {}
}

export class BoxLRTB {
  constructor(
    public readonly left: number,
    public readonly right: number,
    public readonly top: number,
    public readonly bottom: number,
  ) {}
}

export class BoxDiagonal {
  constructor(
    public readonly leftTop: vec2,
    public readonly rightBottom: vec2,
  ) {}
}

export type Box = BoxCenterSize | BoxLRTB | BoxDiagonal

export const boxCenterSizeToLRTB = (cs: BoxCenterSize): BoxLRTB => ({
  left: cs.center[0] - cs.size[0] * 0.5,
  right: cs.center[0] + cs.size[0] * 0.5,
  top: cs.center[1] - cs.size[1] * 0.5,
  bottom: cs.center[1] - cs.size[1] * 0.5,
})
export const boxLRTBToCenterSize = (lftb: BoxLRTB): BoxCenterSize => ({
  center: vec2.fromValues(
    (lftb.left + lftb.right) * 0.5,
    (lftb.top + lftb.bottom) * 0.5,
  ),
  size: vec2.fromValues(lftb.right - lftb.left, lftb.bottom - lftb.top),
})
export const boxDiagonalToLRTB = (diagnal: BoxDiagonal): BoxLRTB => ({
  left: diagnal.leftTop[0],
  right: diagnal.rightBottom[0],
  top: diagnal.leftTop[1],
  bottom: diagnal.rightBottom[1],
})
// export const boxDiagonalToCenterSize = fcompose(
//   boxDiagonalToLRTB,
//   boxLRTBToCenterSize,
// )
export const boxLRTBToDiagonal = (lftb: BoxLRTB): BoxDiagonal => ({
  leftTop: vec2.fromValues(lftb.left, lftb.top),
  rightBottom: vec2.fromValues(lftb.right, lftb.bottom),
})

export const boxCenterSizePoints = (b: BoxCenterSize) =>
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
export const boxLRTBPoints = (b: BoxLRTB) => [
  vec2.fromValues(b.left, b.top),
  vec2.fromValues(b.right, b.top),
  vec2.fromValues(b.right, b.bottom),
  vec2.fromValues(b.left, b.bottom),
]

export const onBoxLRTB = (b: BoxLRTB) => (p: vec2) =>
  isInRange(b.left, b.right)(p[0]) && isInRange(b.bottom, b.top)(p[1])

const identity = <T>(x: T) => x
export const onBox = (b: Box) =>
  match(b)
    .with(P.instanceOf(BoxLRTB), onBoxLRTB)
    .with(P.instanceOf(BoxCenterSize), fcompose(boxCenterSizeToLRTB, onBoxLRTB))
    .with(P.instanceOf(BoxDiagonal), fcompose(boxDiagonalToLRTB, onBoxLRTB))
    .exhaustive()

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
