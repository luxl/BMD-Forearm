import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { Point } from "../geometry2d/point"
import { Line } from "../geometry2d/line"
import {
  BaseModel,
  GeneralZones,
  farPoint,
  getPointRotation,
} from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import {
  AngleBase,
  DrawingState,
  Entity2d,
  MeasurelineBase,
  defaultColor,
} from "./entity2d"

type AnglelineOtherZone = "point1" | "point2" | "point3"
export type AngleZone = AnglelineOtherZone | GeneralZones
export class Angle extends Entity2d {
  readonly sectorRadius = 50
  constructor(
    public readonly base: AngleBase,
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
    return vec2.clone(this.base.point2)
  }

  getRadiansRange() {
    const a1 = vec2.angle(this.base.point2, this.base.point1)
    const a2 = vec2.angle(this.base.point2, this.base.point3)
    return a1 > a2 ? { start: a2, end: a1 } : { start: a1, end: a2 }
  }
  baseModels(): { model: BaseModel; zone: AngleZone }[] {
    const drawing2: { model: BaseModel; zone: AngleZone }[] =
      this.drawing === 0
        ? []
        : [
            { model: new Point(this.base.point3), zone: "point3" },
            {
              model: getPointRotation(this.base.point2, this.base.point3),
              zone: "rotate",
            },
            {
              model: new Line(this.base.point2, this.base.point3),
              zone: "move",
            },
          ]
    return [
      { model: new Point(this.base.point1), zone: "point1" },
      { model: new Point(this.base.point2), zone: "point2" },

      {
        model: getPointRotation(this.base.point1, this.base.point2),
        zone: "rotate",
      },
      {
        model: getPointRotation(this.base.point2, this.base.point1),
        zone: "rotate",
      },
      {
        model: getPointRotation(this.base.point3, this.base.point2),
        zone: "rotate",
      },

      { model: new Line(this.base.point1, this.base.point2), zone: "move" },

      {
        model: new Point(
          this.base.point2,
          false,
          { start: 0, end: this.sectorRadius },
          this.getRadiansRange(),
        ),
        zone: "move",
      },
      ...drawing2,
    ]
  }

  setOptions(o: Partial<Angle>) {
    const update = updateClass<Angle>(
      (x) =>
        new Angle(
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
    return new Angle(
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

  editOnMove(hotZone: AngleZone, drag: Drag): Entity2d {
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
            point1: current,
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
      .with("point3", () =>
        this.setOptions({
          base: {
            ...this.base,
            point3: current,
          },
        }),
      )

      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))
      .with(P.union("none", "scale"), () => this as Angle)
      .exhaustive()
  }
  drawingStates(): DrawingState[] {
    return ["complete", 0, 1]
  }
  drawOnDown(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return match(this.drawing)
      .with("unstart", () =>
        this.setOptions({
          drawing: 0,
          base: {
            ...this.base,
            point1: d,
            point2: d,
            point3: farPoint,
          },
        }),
      )
      .otherwise(() => this.clone())
  }

  drawOnMove(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return match(this.drawing)
      .with(0, () =>
        this.setOptions({
          base: {
            ...this.base,
            point2: d,
          },
        }),
      )
      .with(1, () => this.setOptions({ base: { ...this.base, point3: d } }))
      .with("complete", () => this.clone())
      .otherwise(() => this.clone())
  }
  drawOnUp(drag: Drag): {
    entity: Entity2d
    hitCancel?: boolean | undefined
  } {
    const hotZone = this.hotZone(drag.current)
    return match(this.drawing)
      .with(0, () => ({
        entity: this.setOptions({
          drawing: 1,
        }),
        hitCancel: hotZone === "point1",
      }))
      .with(1, () => ({ entity: this.setOptions({ drawing: "complete" }) }))
      .with("complete", () => ({ entity: this.clone() }))
      .otherwise(() => ({ entity: this.clone() }))
  }
}
