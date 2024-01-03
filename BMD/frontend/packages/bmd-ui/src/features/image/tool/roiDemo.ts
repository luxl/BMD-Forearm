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
  MeasurelineBase,
  RoiDemoBase,
  defaultColor,
} from "./entity2d"

type RoiDemoOtherZone =
  | "point1"
  | "point2"
  | "line12"
  | "point3"
  | "point4"
  | "point5"
  | "point6"
  | "line34"
  | "line45"
  | "line56"
  | "line63"
  | "box"
  | "point7"

export type RoiDemoZone = RoiDemoOtherZone | GeneralZones
export class RoiDemo extends Entity2d {
  constructor(
    public readonly base: RoiDemoBase,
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
      vec2.add(vec2.create(), this.base.point1, this.base.point2),
    )
  }

  baseModels(): { model: BaseModel; zone: RoiDemoZone; isHiden: boolean }[] {
    const isHiden = false
    return [
      { model: new Point(this.base.point1), zone: "point1", isHiden },
      { model: new Point(this.base.point2), zone: "point2", isHiden },
      {
        model: new Point(
          this.gravitPoint(),
          true,
          { start: 0, end: 100 },
          { start: 0, end: 100 },
        ),
        zone: "move",
        isHiden,
      },
      {
        model: getPointRotation(this.base.point1, this.base.point2),
        zone: "rotate",
        isHiden,
      },
      {
        model: getPointRotation(this.base.point2, this.base.point1),
        zone: "rotate",
        isHiden,
      },
      { model: this.base.box, zone: "move", isHiden },
      {
        model: new Line(this.base.point1, this.base.point2),
        zone: "move",
        isHiden,
      },
    ]
  }

  setOptions(o: Partial<RoiDemo>) {
    const update = updateClass<RoiDemo>(
      (x) =>
        new RoiDemo(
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
    return new RoiDemo(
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

  editOnMove(hotZone: RoiDemoZone, drag: Drag): Entity2d {
    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return match(hotZone)
      .with("point1", () =>
        this.setOptions({
          base: {
            ...this.base,
            point1: this.base.point1,
          },
        }),
      )
      .with("point2", () =>
        this.setOptions({
          base: {
            ...this.base,
            point2: current,
          },
        }),
      )

      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))
      .with(P.union("none", "scale"), () => this as RoiDemo)
      .otherwise(() => this as RoiDemo)
  }

  drawingStates(): DrawingState[] {
    return ["complete", 0]
  }
  drawOnDown(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return this.setOptions({
      drawing: 0,
      base: { ...this.base, point1: d, point2: d },
    })
  }

  drawOnMove(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return match(this.drawing)
      .with(0, () => {
        return this.setOptions({
          base: {
            ...this.base,
            point2: d,
          },
        })
      })
      .with("complete", () => this.clone())
      .otherwise(() => this.clone())
  }
  drawOnUp(drag: Drag): {
    entity: Entity2d
    hitCancel?: boolean | undefined
  } {
    return match(this.drawing)
      .with(0, () => {
        const hotZone = this.hotZone(drag.current)
        return {
          entity: this.setOptions({
            drawing: "complete",
          }),
          hitCancel: hotZone === "point1",
        }
      })
      .with("complete", () => ({ entity: this.clone() }))
      .otherwise(() => ({ entity: this.clone() }))
  }
}
