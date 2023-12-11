import { mat3, mat4, vec2, vec3 } from "gl-matrix"
import { BaseModel } from "../geometry2d/base"
import { P, match } from "ts-pattern"
import { Line } from "../geometry2d/line"
import { Point } from "../geometry2d/point"
import {
  Box,
  BoxLRTB,
  BoxCenterSize,
  BoxDiagonal,
  boxToCenterSize,
  boxPoints,
} from "../geometry2d/box"
import { EllipseCurve } from "../shader-concern/curve"

export function toGeometry2(
  m: BaseModel,
  modelMatrix: mat3,
  isHiden: boolean = false,
): vec2[] {
  return isHiden
    ? []
    : match(m)
        .with(P.instanceOf(Line), () => {
          const x = m as Line
          const p1 = vec2.transformMat3(vec2.create(), x.start, modelMatrix)
          // vec3.transformMat4(p1, p1, worldClient)
          const p2 = vec2.transformMat3(vec2.create(), x.end, modelMatrix)
          // vec3.transformMat4(p2, p2, worldClient)
          return [p1, p2]
        })
        .with(P.instanceOf(Point), () => {
          const x = m as Point
          const p = vec2.transformMat3(vec2.create(), x.position, modelMatrix)
          const a = Math.atan2(modelMatrix[1], modelMatrix[0])
          const g = new EllipseCurve(
            p[0],
            p[1],
            x.xRadiusRange.end,
            // 200,
            x.yRadiusRange.end,
            x.radiansRange.start + a,
            x.radiansRange.end + a,
            false,
            a,
          )
          return g.getPoints(50)
        })
        .with(
          P.union(
            P.instanceOf(BoxCenterSize),
            P.instanceOf(BoxDiagonal),
            P.instanceOf(BoxLRTB),
          ),
          () => {
            const x = boxToCenterSize(m as Box)

            const points = boxPoints(x).map((s) =>
              vec2.transformMat3(vec2.create(), s, modelMatrix),
            )
            // const points = [vec2.fromValues(20,20),vec2.fromValues(20,40), vec2.fromValues(40,40),vec2.fromValues(40,20)]
            // const points = [vec2.fromValues(20, 20), vec2.fromValues(20, 40)]
            return points
          },
        )
        .otherwise(() => [])
}
