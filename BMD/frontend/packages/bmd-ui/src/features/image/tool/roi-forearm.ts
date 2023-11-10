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
  RoiForearmBase,
} from "./entity2d"

import { vec2ApplyInverMat3, vec2ApplyMat3 } from "./roi"
import {
  BoxCenterSize,
  BoxDiagonal,
  boxPoints,
  boxToDiagonal,
  modifyBoxModelMatrix,
} from "@features/image/geometry2d/box.ts"

export type RoiForearmZone = string | GeneralZones
export class RoiForearm extends Entity2d {
  constructor(
    public readonly base: RoiForearmBase,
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
    return vec2.multiply(
      vec2.create(),
      vec2.fromValues(0.5, 0.5),
      vec2.add(
        vec2.create(),
        this.base.topLine.point1,
        this.base.topLine.point2,
      ),
    )
  }
  baseModels(): {
    model: BaseModel
    zone: RoiForearmZone
    isHiden?: boolean
  }[] {
    console.log("this.base", this.base)
    const udBox = boxToDiagonal(this.base.ud)

    const udPoints = boxPoints(udBox)

    const rectBox = boxToDiagonal(this.base.rect33)

    const rectPoints = boxPoints(rectBox)

    const isHiden = true
    return [
      {
        model: new Point(this.base.topLine.point1),
        zone: "rotate",
        isHiden,
      },
      {
        model: new Point(this.base.topLine.point2),
        zone: "rotate",
        isHiden,
      },
      {
        model: new Line(this.base.topLine.point1, this.base.topLine.point2),
        zone: "move",
      },

      { model: new Point(udPoints[0]), zone: "udPoint1", isHiden: true },
      { model: new Point(udPoints[1]), zone: "udPoint2", isHiden: true },
      { model: new Point(udPoints[2]), zone: "udPoint3", isHiden: true },
      { model: new Point(udPoints[3]), zone: "udPoint4", isHiden: true },
      // {
      //   model: new Line(udPoints[0], udPoints[1]),
      //   zone: "line1",
      // },
      {
        model: new Point(this.base.udDividingLine.point1),
        zone: "udDividingLineP1",
        isHiden,
      },
      {
        model: new Point(this.base.udDividingLine.point2),
        zone: "udDividingLineP2",
        isHiden,
      },
      {
        model: new Line(
          this.base.udDividingLine.point1,
          this.base.udDividingLine.point2,
        ),
        zone: "udDividingLineMove",
      },

      { model: new Point(rectPoints[0]), zone: "rectBox1", isHiden: true },
      { model: new Point(rectPoints[1]), zone: "rectBox2", isHiden: true },
      { model: new Point(rectPoints[2]), zone: "rectBox3", isHiden: true },
      { model: new Point(rectPoints[3]), zone: "rectBox4", isHiden: true },
      {
        model: new Point(this.base.rect33DividingLine.point1),
        zone: "rectDividingLineP1",
        isHiden,
      },
      {
        model: new Point(this.base.rect33DividingLine.point2),
        zone: "rectDividingLineP2",
        isHiden,
      },
      {
        model: new Line(
          this.base.rect33DividingLine.point1,
          this.base.rect33DividingLine.point2,
        ),
        zone: "rectDividingLineMove",
      },

      {
        model: udBox,
        zone: "udMove",
      },
      {
        model: rectBox,
        zone: "rectBoxMove",
      },
    ]
  }

  setOptions(o: Partial<RoiForearm>) {
    const update = updateClass<RoiForearm>(
      (x) =>
        new RoiForearm(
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
    return new RoiForearm(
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

  editOnMove(hotZone: RoiForearmZone, drag: Drag): Entity2d {
    console.log("hotZone", hotZone)
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)
    const udBox = boxToDiagonal(this.base.ud)

    const udCurrent = vec2ApplyInverMat3(this.base.ud.modelMatrix)(current)
    const udLast = vec2ApplyInverMat3(this.base.ud.modelMatrix)(last)
    const udDelta = vec2.sub(vec2.create(), udCurrent, udLast)

    const rectBox = boxToDiagonal(this.base.rect33)

    const rectCurrent = vec2ApplyInverMat3(this.base.rect33.modelMatrix)(
      current,
    )
    const rectLast = vec2ApplyInverMat3(this.base.rect33.modelMatrix)(last)
    const rectDelta = vec2.sub(vec2.create(), rectCurrent, rectLast)

    return match(hotZone)
      .with("udMove", () => {
        const newModelMatrix = mat3.mul(
          mat3.create(),
          mat3.fromTranslation(mat3.create(), delta),
          this.base.ud.modelMatrix,
        )
        return this.setOptions({
          base: {
            ...this.base,
            ud: modifyBoxModelMatrix((m) => newModelMatrix)(udBox),
            udDividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point1,
                delta,
              ),
              point2: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point2,
                delta,
              ),
            },
          },
        })
      })
      .with("rectBoxMove", () => {
        const newModelMatrix = mat3.mul(
          mat3.create(),
          mat3.fromTranslation(mat3.create(), delta),
          this.base.rect33.modelMatrix,
        )
        return this.setOptions({
          base: {
            ...this.base,
            rect33: modifyBoxModelMatrix((m) => newModelMatrix)(rectBox),
            rect33DividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point1,
                delta,
              ),
              point2: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point2,
                delta,
              ),
            },
          },
        })
      })
      .with("udPoint1", () => {
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              vec2.add(vec2.create(), udBox.leftTop, udDelta),
              udBox.rightBottom,
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point1,
                vec2.fromValues(0, delta[1]),
              ),
              point2: this.base.udDividingLine.point2,
            },
          },
        })
      })
      .with("udPoint2", () => {
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              vec2.fromValues(udBox.leftTop[0], udBox.leftTop[1] + udDelta[1]),
              vec2.fromValues(
                udBox.rightBottom[0] + udDelta[0],
                udBox.rightBottom[1],
              ),
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point1,
                vec2.fromValues(0, delta[1]),
              ),
              point2: this.base.udDividingLine.point2,
            },
          },
        })
      })
      .with("udPoint3", () => {
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              udBox.leftTop,
              vec2.add(vec2.create(), udBox.rightBottom, udDelta),
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: this.base.udDividingLine.point1,
              point2: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point2,
                vec2.fromValues(0, delta[1]),
              ),
            },
          },
        })
      })
      .with("udPoint4", () => {
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              vec2.fromValues(udBox.leftTop[0] + udDelta[0], udBox.leftTop[1]),
              vec2.fromValues(
                udBox.rightBottom[0],
                udBox.rightBottom[1] + udDelta[1],
              ),
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: this.base.udDividingLine.point1,
              point2: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point2,
                vec2.fromValues(0, delta[1]),
              ),
            },
          },
        })
      })
      .with("rectBox1", () => {
        return this.setOptions({
          base: {
            ...this.base,
            rect33: new BoxDiagonal(
              vec2.add(vec2.create(), rectBox.leftTop, rectDelta),
              rectBox.rightBottom,
              rectBox.modelMatrix,
            ),
            rect33DividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point1,
                vec2.fromValues(0, delta[1]),
              ),
              point2: this.base.rect33DividingLine.point2,
            },
          },
        })
      })
      .with("rectBox2", () => {
        return this.setOptions({
          base: {
            ...this.base,
            rect33: new BoxDiagonal(
              vec2.fromValues(
                rectBox.leftTop[0],
                rectBox.leftTop[1] + rectDelta[1],
              ),
              vec2.fromValues(
                rectBox.rightBottom[0] + rectDelta[0],
                rectBox.rightBottom[1],
              ),
              rectBox.modelMatrix,
            ),
            rect33DividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point1,
                vec2.fromValues(0, delta[1]),
              ),
              point2: this.base.rect33DividingLine.point2,
            },
          },
        })
      })
      .with("rectBox3", () => {
        return this.setOptions({
          base: {
            ...this.base,
            rect33: new BoxDiagonal(
              rectBox.leftTop,
              vec2.add(vec2.create(), rectBox.rightBottom, rectDelta),
              rectBox.modelMatrix,
            ),
            rect33DividingLine: {
              point1: this.base.rect33DividingLine.point1,
              point2: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point2,
                vec2.fromValues(0, delta[1]),
              ),
            },
          },
        })
      })
      .with("rectBox4", () => {
        return this.setOptions({
          base: {
            ...this.base,
            rect33: new BoxDiagonal(
              vec2.fromValues(
                rectBox.leftTop[0] + rectDelta[0],
                rectBox.leftTop[1],
              ),
              vec2.fromValues(
                rectBox.rightBottom[0],
                rectBox.rightBottom[1] + rectDelta[1],
              ),
              rectBox.modelMatrix,
            ),
            rect33DividingLine: {
              point1: this.base.rect33DividingLine.point1,
              point2: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point2,
                vec2.fromValues(0, delta[1]),
              ),
            },
          },
        })
      })
      .with("line1", () => {
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              vec2.add(
                vec2.create(),
                udBox.leftTop,
                vec2.fromValues(0, udDelta[1]),
              ),
              udBox.rightBottom,
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point1,
                vec2.fromValues(0, delta[1]),
              ),
              point2: this.base.udDividingLine.point2,
            },
          },
        })
      })
      .with("udDividingLineP2", () => {
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              vec2.fromValues(udBox.leftTop[0] + 0, udBox.leftTop[1]),
              vec2.fromValues(
                udBox.rightBottom[0],
                udBox.rightBottom[1] + udDelta[1],
              ),
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: this.base.udDividingLine.point1,
              point2: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point2,
                vec2.fromValues(0, delta[1]),
              ),
            },
          },
        })
      })
      .with("udDividingLineMove", () => {
        return this.setOptions({
          base: {
            ...this.base,
            udDividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point1,
                vec2.fromValues(delta[0], 0),
              ),
              point2: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point2,
                vec2.fromValues(delta[0], 0),
              ),
            },
          },
        })
      })
      .with("rectDividingLineMove", () => {
        return this.setOptions({
          base: {
            ...this.base,
            rect33DividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point1,
                vec2.fromValues(delta[0], 0),
              ),
              point2: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point2,
                vec2.fromValues(delta[0], 0),
              ),
            },
          },
        })
      })
      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))

      .otherwise(() => this as RoiForearm)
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
