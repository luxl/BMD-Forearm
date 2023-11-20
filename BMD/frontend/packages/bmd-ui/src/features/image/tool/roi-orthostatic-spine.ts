import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { Point } from "../geometry2d/point"
import { Line } from "../geometry2d/line"
import { BaseModel, GeneralZones, getPointRotation } from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import {
  DrawingState,
  Entity2d,
  defaultColor,
  rotate,
  RoiOrthostaticBase,
  EntityOperationMode,
  BaseModelResult,
} from "./entity2d"

import { vec2ApplyInverMat3, vec2ApplyMat3 } from "./roi"

export type RoiOrthostaticZone = string | GeneralZones
export class RoiOrthostatic extends Entity2d {
  constructor(
    public readonly base: RoiOrthostaticBase,
    public readonly id: string,
    public readonly index = 0,
    public readonly modelMatrix: mat3 = mat3.create(),
    public readonly hovering = false,
    public readonly editing = false,
    public readonly drawing: DrawingState = 0,
    public readonly color: vec4 = defaultColor,
  ) {
    super(base, id, index, modelMatrix, hovering, editing, drawing, color)
  }
  gravitPoint() {
    return vec2.create()
  }
  baseModels(mode: EntityOperationMode): {
    model: BaseModel
    zone: RoiOrthostaticZone
    isHiden?: boolean
  }[] {
    const toRotate = (p: vec2, modelMatrix: mat3) =>
      vec2.transformMat3(vec2.create(), p, modelMatrix)

    const points = this.base.spines
      .map((v, index) => {
        const point1 = {
          model: new Point(toRotate(v.point1, v.modelMatrix)),
          zone: `point${index * 2 + 1}`,
          isHiden: true,
        }
        const point2 = {
          model: new Point(toRotate(v.point2, v.modelMatrix)),
          zone: `point${index * 2 + 2}`,
          isHiden: true,
        }
        return [point1, point2]
      })
      .flat()
    const lines = this.base.spines.map((v, index) => ({
      model: new Line(
        toRotate(v.point1, v.modelMatrix),
        toRotate(v.point2, v.modelMatrix),
      ),
      zone: `line${index + 1}`,
    }))

    const showLines = this.base.spines.flatMap((v, index) => {
      if (index === this.base.spines.length - 1) {
        return []
      }
      if (!this.base.spines[index + 1]) {
        return []
      }
      return [
        {
          model: new Line(
            toRotate(v.point1, v.modelMatrix),
            toRotate(
              this.base.spines[index + 1]!.point1,
              this.base.spines[index + 1]!.modelMatrix,
            ),
          ),
          zone: `none`,
        },
        {
          model: new Line(
            toRotate(v.point2, v.modelMatrix),
            toRotate(
              this.base.spines[index + 1]!.point2,
              this.base.spines[index + 1]!.modelMatrix,
            ),
          ),
          zone: `none`,
        },
      ]
    })

    const rotateModels: BaseModelResult[] = [...points]
    const moveModels: BaseModelResult[] = [...lines]
    const shownModels: BaseModelResult[] = [...showLines]
    return match(mode)
      .with("general", () => [...rotateModels, ...moveModels])
      .with("move", () => [
        ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        ...moveModels,
      ])
      .with("rotate", () => [
        ...rotateModels,
        ...moveModels.map((m) => ({ ...m, zone: "none" })),
      ])
      .with("shown", () => [
        ...shownModels,
        ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        ...moveModels.map((m) => ({ ...m, zone: "none" })),
      ])
      .exhaustive()
  }

  setOptions(o: Partial<RoiOrthostatic>) {
    const update = updateClass<RoiOrthostatic>(
      (x) =>
        new RoiOrthostatic(
          x.base,
          x.id,
          x.index,
          x.modelMatrix,
          x.hovering,
          x.editing,
          x.drawing,
          x.color,
        ),
    )
    return update(this, o)
  }
  clone() {
    return new RoiOrthostatic(
      this.base,
      this.id,
      this.index,
      this.modelMatrix,
      this.hovering,
      this.editing,
      this.drawing,
      this.color,
    )
  }

  editOnMove(hotZone: RoiOrthostaticZone, drag: Drag): Entity2d {
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)

    return match(hotZone)
      .with(
        P.when((s) => s.slice(0, 4) === "line"),
        () => {
          const index = parseInt(
            (hotZone.match(/\d+/g)?.map(Number) || []).join(""),
          )
          const points = this.base.spines.slice()
          const pointsIndex = points[index - 1]!
          //
          // const currentLine = vec2ApplyInverMat3(pointsIndex.modelMatrix)(
          //   vec2.fromValues(0, current[1]),
          // )
          // const lastLine = vec2ApplyInverMat3(pointsIndex.modelMatrix)(
          //   vec2.fromValues(0, last[1]),
          // )
          // const delta = vec2.sub(vec2.create(), currentLine, lastLine)
          // pointsIndex.point1 = vec2.add(
          //   vec2.create(),
          //   pointsIndex.point1!,
          //   delta,
          // )
          // pointsIndex.point2 = vec2.add(
          //   vec2.create(),
          //   pointsIndex.point2!,
          //   delta,
          // )

          pointsIndex.modelMatrix = mat3.mul(
            mat3.create(),
            mat3.fromTranslation(mat3.create(), vec2.fromValues(0, delta[1])),
            pointsIndex.modelMatrix,
          )

          return this.setOptions({
            base: {
              ...this.base,
              spines: points,
            },
          })
        },
      )
      .with(
        P.when((s) => s.slice(0, 5) === "point"),
        () => {
          const index = parseInt(
            (hotZone.match(/\d+/g)?.map(Number) || []).join(""),
          )
          const points = this.base.spines.slice()
          const currIndexPoint = points[Math.round(index / 2) - 1]!

          const rotationPoint = vec2.fromValues(
            (currIndexPoint.point1[0] + currIndexPoint.point2[0]) * 0.5,
            (currIndexPoint.point1[1] + currIndexPoint.point2[1]) * 0.5,
          )

          const curr = vec2ApplyInverMat3(currIndexPoint.modelMatrix)(current)
          const la = vec2ApplyInverMat3(currIndexPoint.modelMatrix)(last)
          const r = rotate(curr, la, rotationPoint)
          currIndexPoint.modelMatrix = mat3.mul(
            mat3.create(),
            currIndexPoint.modelMatrix,
            r,
          )
          return this.setOptions({
            base: {
              ...this.base,
              spines: points,
            },
          })
        },
      )
      .otherwise(() => this as RoiOrthostatic)
  }
  drawingStates(): DrawingState[] {
    return ["complete", 0]
  }
  drawOnDown(drag: Drag): Entity2d {
    return this.clone()
  }

  drawOnMove(drag: Drag): Entity2d {
    return this.clone()
  }
  drawOnUp(drag: Drag): {
    entity: Entity2d
    hitCancel?: boolean | undefined
  } {
    return { entity: this.clone() }
    // return match(this.drawing)
    //   .with(0, () => {
    //     const hotZone = this.hotZone(drag.current)
    //     return {
    //       entity: this.setOptions({
    //         drawing: "complete",
    //       }),
    //       hitCancel: hotZone === "point1",
    //     }
    //   })
    //   .with("complete", () => ({ entity: this.clone() }))
    //   .otherwise(() => ({ entity: this.clone() }))
  }
}
