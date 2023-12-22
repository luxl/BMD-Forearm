import { mat3, vec2 } from "gl-matrix"
import { Box, BoxCenterSize, BoxDiagonal, BoxLRTB, onBox } from "./box"
import { Line, generalLineWidth, onLine } from "./line"
import { Point, generalPointSize, onPoint } from "./point"
import { P, match } from "ts-pattern"

export type GeneralZones = "move" | "scale" | "rotate" | "none"
// export enum BaseModelName {
//   box = "box",
//   point = "point",
//   line = "line",
// }

// export const farPoint = vec2.fromValues(Infinity, Infinity)
export const farPoint = vec2.fromValues(1000, 1000)
export type BaseModel = Line | Point | Box

export const isLine = (model: BaseModel) => model instanceof Line
export const isPoint = (model: BaseModel) => model instanceof Point
export const isBox = (model: BaseModel) =>
  model instanceof (BoxCenterSize || BoxDiagonal || BoxLRTB)

export const baseModelType = (model: BaseModel) => {
  return match(model)
    .with(P.instanceOf(Line), () => "line")
    .with(P.instanceOf(Point), () => "point")
    .with(
      P.union(
        P.instanceOf(BoxCenterSize),
        P.instanceOf(BoxDiagonal),
        P.instanceOf(BoxLRTB),
      ),
      onBox,
    )
    .exhaustive()
}
export const isOnModel = (model: BaseModel) => {
  return match(model)
    .with(P.instanceOf(Line), onLine)
    .with(P.instanceOf(Point), onPoint)
    .with(
      P.union(
        P.instanceOf(BoxCenterSize),
        P.instanceOf(BoxDiagonal),
        P.instanceOf(BoxLRTB),
      ),
      onBox,
    )
    .exhaustive()
}

export function outerHalfRoundRadiansRange(
  p1: vec2,
  p2: vec2,
  // modelMatrix: mat3
) {
  // const p1Client = vec2.transformMat3(vec2.create(), p1, modelMatrix);
  // const p2Client = vec2.transformMat3(vec2.create(), p2, modelMatrix);

  const vector = vec2.sub(vec2.create(), p2, p1)
  const angle = Math.atan2(-vector[1], -vector[0]) + Math.PI
  return { start: angle + Math.PI * 0.5, end: angle + Math.PI * 1.5 }
}

export const getPoint = (
  p: vec2,
  pointSize: number = generalPointSize,
): Point =>
  new Point(p, false, { start: 0, end: pointSize }, { start: 0, end: pointSize })

export const getPointRotation = (
  p1: vec2,
  p2: vec2 = vec2.create(),
  pointSize: number = generalPointSize,
) =>
  new Point(
    p1,
    false,
    { start: 0, end: pointSize },
    { start: 0, end: pointSize },
    // outerHalfRoundRadiansRange(p1, p2)
    { start: 0, end: Math.PI * 2 },
  )

export const getLine = (p1: vec2, p2: vec2) =>
  new Line(p1, p2, generalLineWidth)

export const fixedPoint = (f: (x: number) => number) => (point: Point) => {
  return new Point(
    point.position,
    false,
    {
      start: f(point.xRadiusRange.start),
      end: f(point.xRadiusRange.end),
    },
    { start: f(point.yRadiusRange.start), end: f(point.yRadiusRange.end) },
    { start: point.radiansRange.start, end: point.radiansRange.end },
  )
}
