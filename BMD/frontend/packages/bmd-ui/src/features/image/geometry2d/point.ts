import { vec2 } from "gl-matrix"
import { in2PI, isInRange } from "./utils"
export const generalPointSize = 5
export const generalCircleRadius = 10
export const hotZoneSize = 15
export class Point {
  readonly tag = "point"
  constructor(
    public readonly position: vec2,
    public readonly isEmpty: boolean = true,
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

export const pointToIndices = (
  center: vec2,
  radius: number,
  segments: number = 10,
) => {
  const points = [center]
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2
    const x = Math.cos(theta) * radius
    const y = Math.sin(theta) * radius
    points.push(vec2.fromValues(center[0] + x, center[1] + y))
  }
  points.push(points[1]!)
  const indices = points.map((x, i) => i)
  return { points, indices }
}
