import { vec2 } from "gl-matrix"
import { in2PI, isInRange } from "./utils"
const generalPointSize = 5

export class Point {
  constructor(
    public readonly position: vec2,
    public readonly xRadiusRange: { start: number; end: number } = {
      start: 0,
      end: generalPointSize,
    },
    public readonly yRadiusRange: { start: number; end: number } = {
      start: 0,
      end: generalPointSize,
    },
    public readonly radiansRange: { start: number; end: number } = {
      start: 0,
      end: Math.PI * 2,
    },
  ) {}
}
export const fixedPoint = (f: (x: number) => number) => (point: Point) => {
  return new Point(point.position,)
}

export const onPoint = (m: Point) => (p: vec2) => {
  const radians = vec2.angle(
    vec2.sub(vec2.create(), m.position, p),
    vec2.fromValues(1, 0),
  )

  const radiansRangeStart = in2PI(m.radiansRange.start)
  const radiansRangeEnd = in2PI(m.radiansRange.end)

  const inRadianRange =
    radiansRangeStart < radiansRangeEnd
      ? radians >= radiansRangeStart && radians < radiansRangeEnd
      : (radians <= radiansRangeEnd && radians >= 0) ||
        (radians >= radiansRangeStart && radians < Math.PI * 2)

  const distance = vec2.distance(p, m.position)
  const inRadius = isInRange(m.xRadiusRange.start, m.xRadiusRange.end)(distance)
  return inRadianRange && inRadius
}
