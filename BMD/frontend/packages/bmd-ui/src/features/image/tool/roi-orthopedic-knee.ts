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
  RoiOrthopedicKneeBase,
  BaseModelResult,
  EntityOperationMode,
} from "./entity2d"

import { vec2ApplyInverMat3, vec2ApplyMat3 } from "./roi"
import {
  BoxCenterSize,
  BoxDiagonal,
  boxPoints,
  boxToCenterSize,
  boxToDiagonal,
  modifyBoxModelMatrix,
} from "@features/image/geometry2d/box.ts"

export type RoiOrthopedicKneeZone = string | GeneralZones
export class RoiOrthopedicKnee extends Entity2d {
  constructor(
    public readonly base: RoiOrthopedicKneeBase,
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
    zone: RoiOrthopedicKneeZone
    isHiden?: boolean
  }[] {
    console.log("矫形膝", this)
    const box = boxToDiagonal(this.base.box)
    const bPoints = boxPoints(box)

    const isHiden = true
    const rotateModels: BaseModelResult[] = [
      {
        model: getPointRotation(bPoints[0], bPoints[1]),
        zone: "boxPointRotate",
        isHiden,
      },
      {
        model: getPointRotation(bPoints[1], bPoints[1]),
        zone: "boxPointRotate",
        isHiden,
      },
      {
        model: getPointRotation(bPoints[2], bPoints[1]),
        zone: "boxPointRotate",
        isHiden,
      },
      {
        model: getPointRotation(bPoints[3], bPoints[1]),
        zone: "boxPointRotate",
        isHiden,
      },
    ]
    const moveModels: BaseModelResult[] = [
      { model: box, zone: "boxMove" },

      { model: new Point(bPoints[0]), zone: "boxPoint1", isHiden },
      { model: new Point(bPoints[1]), zone: "boxPoint2", isHiden },
      { model: new Point(bPoints[2]), zone: "boxPoint3", isHiden },
      { model: new Point(bPoints[3]), zone: "boxPoint4", isHiden },
    ]
    const shownModels: BaseModelResult[] = []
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

  setOptions(o: Partial<RoiOrthopedicKnee>) {
    const update = updateClass<RoiOrthopedicKnee>(
      (x) =>
        new RoiOrthopedicKnee(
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
    return new RoiOrthopedicKnee(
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

  editOnMove(hotZone: RoiOrthopedicKneeZone, drag: Drag): Entity2d {
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)
    const box = boxToDiagonal(this.base.box)

    const boxCurrent = vec2ApplyInverMat3(this.base.box.modelMatrix)(current)
    const boxLast = vec2ApplyInverMat3(this.base.box.modelMatrix)(last)
    const boxDelta = vec2.sub(vec2.create(), boxCurrent, boxLast)

    return match(hotZone)
      .with("boxMove", () => {
        const newModelMatrix = mat3.mul(
          mat3.create(),
          mat3.fromTranslation(mat3.create(), delta),
          this.base.box.modelMatrix,
        )
        return this.setOptions({
          base: {
            ...this.base,
            box: modifyBoxModelMatrix((m) => newModelMatrix)(box),
          },
        })
      })

      .with("boxPoint1", () => {
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.add(vec2.create(), box.leftTop, boxDelta),
              box.rightBottom,
              box.modelMatrix,
            ),
          },
        })
      })
      .with("boxPoint2", () => {
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.fromValues(box.leftTop[0], box.leftTop[1] + boxDelta[1]),
              vec2.fromValues(
                box.rightBottom[0] + boxDelta[0],
                box.rightBottom[1],
              ),
              box.modelMatrix,
            ),
          },
        })
      })
      .with("boxPoint3", () => {
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              box.leftTop,
              vec2.add(vec2.create(), box.rightBottom, boxDelta),
              box.modelMatrix,
            ),
          },
        })
      })
      .with("boxPoint4", () => {
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.fromValues(box.leftTop[0] + boxDelta[0], box.leftTop[1]),
              vec2.fromValues(
                box.rightBottom[0],
                box.rightBottom[1] + boxDelta[1],
              ),
              box.modelMatrix,
            ),
          },
        })
      })
      .with("boxPointRotate", () => {
        const rotationPoint = vec2ApplyMat3(this.base.box.modelMatrix)(
          boxToCenterSize(this.base.box).center,
        )
        const r = rotate(current, last, rotationPoint)
        const newModelMatrix = mat3.mul(
          mat3.create(),
          r,
          this.base.box.modelMatrix,
        )
        return this.setOptions({
          base: {
            ...this.base,
            box: modifyBoxModelMatrix((m) => newModelMatrix)(box),
          },
        })
      })

      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))

      .otherwise(() => this as RoiOrthopedicKnee)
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
