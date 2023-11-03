import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { Point } from "../geometry2d/point"
import { Line } from "../geometry2d/line"
import {
  BaseModel,
  GeneralZones,
  farPoint,
  getPointRotation,
  isOnModel,
} from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import {
  AngleBase,
  CobeAngleBase,
  DrawingState,
  Entity2d,
  EntityName,
  MeasurelineBase,
  defaultColor,
} from "./entity2d"

type CobeAnglelineOtherZone =
  | "point1"
  | "point2"
  | "point3"
  | "point4"
  | "line12"
  | "line34"
export type CobeAngleZone = CobeAnglelineOtherZone | GeneralZones

export class CobeAngle extends Entity2d {
  readonly sectorRadius = 50
  readonly name = EntityName.cobeAngle
  constructor(
    public readonly base: CobeAngleBase,
    public readonly id: string,
    public readonly index = 0,
    public readonly modelMatrix: mat3 = mat3.create(),
    public readonly hovering = false,
    public readonly editing = false,
    public readonly drawing: DrawingState = 0,
    public readonly color: vec4 = defaultColor
  ) {
    super(base, id, index, modelMatrix, hovering, editing, drawing, color)
  }
  gravitPoint() {
    const p1 = vec2.scale(
      vec2.create(),
      vec2.add(vec2.create(), this.base.point1, this.base.point2),
      0.5
    )
    const p2 = vec2.scale(
      vec2.create(),
      vec2.add(vec2.create(), this.base.point3, this.base.point4),
      0.5
    )

    const p = vec2.scale(vec2.create(), vec2.add(vec2.create(), p1, p2), 0.5)

    return p
  }

  getRadiansRange() {
    const a1 = vec2.angle(this.base.point2, this.base.point1)
    const a2 = vec2.angle(this.base.point2, this.base.point3)
    return a1 > a2 ? { start: a2, end: a1 } : { start: a1, end: a2 }
  }
  baseModels(): {
    model: BaseModel
    zone: CobeAngleZone
    isHiden: boolean
  }[] {
    const hidePoint = false
    const drawing2: {
      model: BaseModel
      zone: CobeAngleZone
      isHiden: boolean
    }[] =
      this.drawing === 0 || this.drawing === 1
        ? []
        : [
            {
              model: new Point(this.base.point3),
              zone: "point3",
              isHiden: hidePoint,
            },
            {
              model: new Point(this.base.point4),
              zone: "point4",
              isHiden: hidePoint,
            },
            {
              model: getPointRotation(this.base.point3, this.base.point4),
              zone: "rotate",

              isHiden: hidePoint,
            },
            {
              model: getPointRotation(this.base.point4, this.base.point3),
              zone: "rotate",
              isHiden: hidePoint,
            },
            {
              model: new Line(this.base.point3, this.base.point4),
              zone: "line34",
              isHiden: false,
            },
            {
              model: new Line(
                vec2.scale(
                  vec2.create(),
                  vec2.add(vec2.create(), this.base.point1, this.base.point2),
                  0.5
                ),
                vec2.scale(
                  vec2.create(),
                  vec2.add(vec2.create(), this.base.point3, this.base.point4),
                  0.5
                )
              ),
              zone: "move",
              isHiden: false,
            },
          ]
    return [
      {
        model: new Point(this.base.point1),
        zone: "point1",
        isHiden: hidePoint,
      },
      {
        model: new Point(this.base.point2),
        zone: "point2",
        isHiden: hidePoint,
      },

      {
        model: getPointRotation(this.base.point1, this.base.point2),
        zone: "rotate",
        isHiden: hidePoint,
      },
      {
        model: getPointRotation(this.base.point2, this.base.point1),
        zone: "rotate",
        isHiden: hidePoint,
      },

      {
        model: new Line(this.base.point1, this.base.point2),
        zone: "line12",
        isHiden: false,
      },
      ...drawing2,
    ]
  }

  setOptions(o: Partial<CobeAngle>) {
    const update = updateClass<CobeAngle>(
      (x) =>
        new CobeAngle(
          x.base,
          x.id,
          x.index,
          x.modelMatrix,
          x.hovering,
          x.editing,
          x.drawing,
          x.color
        )
    )
    return update(this, o)
  }
  clone() {
    return new CobeAngle(
      this.base,
      this.id,
      this.index,
      this.modelMatrix,
      this.hovering,
      this.editing,
      this.drawing,
      this.color
    )
  }

  editOnMove(hotZone: CobeAngleZone, drag: Drag): Entity2d {
    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix)
    )
    const last = vec2.transformMat3(
      vec2.create(),
      drag.last,
      mat3.invert(mat3.create(), this.modelMatrix)
    )
    const delta = vec2.sub(vec2.create(), current, last)
    return match(hotZone)
      .with("point1", () =>
        this.setOptions({
          base: {
            ...this.base,
            point1: current,
          },
        })
      )
      .with("point2", () =>
        this.setOptions({
          base: {
            ...this.base,
            point2: current,
          },
        })
      )
      .with("point3", () =>
        this.setOptions({
          base: {
            ...this.base,
            point3: current,
          },
        })
      )
      .with("point4", () =>
        this.setOptions({
          base: {
            ...this.base,
            point4: current,
          },
        })
      )
      .with("line12", () =>
        this.setOptions({
          base: {
            ...this.base,
            point1: vec2.add(vec2.create(), this.base.point1, delta),
            point2: vec2.add(vec2.create(), this.base.point2, delta),
          },
        })
      )
      .with("line34", () =>
        this.setOptions({
          base: {
            ...this.base,
            point3: vec2.add(vec2.create(), this.base.point3, delta),
            point4: vec2.add(vec2.create(), this.base.point4, delta),
          },
        })
      )
      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))
      .with(P.union("none", "scale"), () => this as CobeAngle)
      .exhaustive()
  }
  drawingStates(): DrawingState[] {
    return ["complete", 0, 1, 2]
  }
  drawOnDown(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix)
    )

    return match(this.drawing)
      .with("unstart", () =>
        this.setOptions({
          base: {
            ...this.base,
            point1: d,
            point2: d,
            point3: farPoint,
            point4: farPoint,
          },
          drawing: 0,
        })
      )
      .with(1, () =>
        this.setOptions({
          base: { ...this.base, point3: d, point4: d },
          drawing: 2,
        })
      )
      .otherwise(() => this.clone())
  }

  drawOnMove(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix)
    )
    return match(this.drawing)
      .with(0, () =>
        this.setOptions({
          base: {
            ...this.base,
            point2: d,
          },
        })
      )
      .with(2, () =>
        this.setOptions({
          base: { ...this.base, point4: d },
        })
      )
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
      .with(2, () => ({ entity: this.setOptions({ drawing: "complete" }) }))
      .otherwise(() => ({ entity: this.clone() }))
  }
}
