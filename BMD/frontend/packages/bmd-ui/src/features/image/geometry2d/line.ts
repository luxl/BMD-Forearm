import { mat3, vec2 } from "gl-matrix"
import { isInRange } from "./utils"
export const generalLineWidth = 3
export class Line {
  readonly tag = "line"
  constructor(
    public readonly start: vec2,
    public readonly end: vec2,
    public readonly width: number = generalLineWidth,
  ) {}
}

export const onLine = (m: Line) => (p: vec2) => {
  const normal = vec2.sub(vec2.create(), m.end, m.start)
  // const xAxis = new Vector2(1,0);

  const a = vec2.angle(normal, vec2.fromValues(1, 0))
  const angle = normal[1] < 0 ? a : -a

  const center = vec2.fromValues(
    (m.start[0] + m.end[0]) * 0.5,
    (m.start[1] + m.end[1]) * 0.5,
  )

  const trans = mat3.fromTranslation(
    mat3.create(),
    vec2.fromValues(-center[0], -center[1]),
  )
  const transInverse = mat3.invert(mat3.create(), trans)
  const rotation = mat3.fromRotation(mat3.create(), angle)
  const affine = mat3.multiply(
    mat3.create(),
    transInverse,
    mat3.multiply(mat3.create(), rotation, trans),
  )
  const start_r = vec2.transformMat3(vec2.create(), m.start, affine)
  const end_r = vec2.transformMat3(vec2.create(), m.end, affine)

  const p_r = vec2.transformMat3(vec2.create(), p, affine)

  const left = Math.min(start_r[0], end_r[0]) - m.width
  const right = Math.max(start_r[0], end_r[0]) + m.width
  const top = Math.min(start_r[1], end_r[1]) - m.width
  const bottom = Math.max(start_r[1], end_r[1]) + m.width

  return isInRange(left, right)(p_r[0]) && isInRange(top, bottom)(p_r[1])
}
