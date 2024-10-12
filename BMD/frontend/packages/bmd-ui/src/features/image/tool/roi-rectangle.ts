import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import {
  BoxCenterSize,
  BoxDiagonal,
  BoxLRTB,
  boxCenterSizePoints,
  boxDiagonalToLRTB,
  boxLRTBPoints,
  boxLRTBToCenterSize,
  boxToCenterSize,
  boxToDiagonal,
} from "../geometry2d/box"
import { Point } from "../geometry2d/point"
import { Line } from "../geometry2d/line"
import { pipe } from "@mobily/ts-belt"
import { fcompose } from "@features/inkstone"
import {
  BaseModel,
  GeneralZones,
  getPointRotation,
  isOnModel,
} from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import { DrawingState, Entity2d, RoiBase, defaultColor } from "./entity2d"

type RoiOtherZone =
  | "point1"
  | "point2"
  | "point3"
  | "point4"
  | "line12"
  | "line23"
  | "line34"
  | "line41"
export type RoiZone = RoiOtherZone | GeneralZones
export class Roi extends Entity2d {
  constructor(
    public readonly base: RoiBase,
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
    return match(this.base.box)
      .with(P.instanceOf(BoxCenterSize), (b) => b.center)
      .with(P.instanceOf(BoxLRTB), (b) => boxLRTBToCenterSize(b).center)
      .with(
        P.instanceOf(BoxDiagonal),
        (b) => pipe(b, boxDiagonalToLRTB, boxLRTBToCenterSize).center,
      )
      .exhaustive()
  }
  getPoints() {
    // Tuple 4
    return match(this.base.box)
      .with(P.instanceOf(BoxCenterSize), boxCenterSizePoints)
      .with(P.instanceOf(BoxLRTB), boxLRTBPoints)
      .with(
        P.instanceOf(BoxDiagonal),
        fcompose(boxDiagonalToLRTB, boxLRTBPoints),
      )
      .exhaustive()
  }

  baseModels(): { model: BaseModel; zone: RoiZone }[] {
    const points = this.getPoints()
    const b = boxToCenterSize(this.base.box)
    return [
      { model: new Point(points[0]!), zone: "point1" },
      { model: new Point(points[1]!), zone: "point2" },
      { model: new Point(points[2]!), zone: "point3" },
      { model: new Point(points[3]!), zone: "point4" },
      {
        model: new Point(
          this.gravitPoint(),
          false,
          { start: 0, end: b.size[0] * 0.5 },
          { start: 0, end: b.size[1] * 0.5 },
        ),
        zone: "move",
      },
      { model: getPointRotation(points[0]!, points[2]!), zone: "rotate" },
      { model: getPointRotation(points[1]!, points[3]!), zone: "rotate" },
      { model: getPointRotation(points[2]!, points[0]!), zone: "rotate" },
      { model: getPointRotation(points[3]!, points[1]!), zone: "rotate" },
      { model: new Line(points[0]!, points[1]!), zone: "line12" },
      { model: new Line(points[1]!, points[2]!), zone: "line23" },
      { model: new Line(points[2]!, points[3]!), zone: "line34" },
      { model: new Line(points[3]!, points[0]!), zone: "line41" },
      { model: this.base.box, zone: "move" },
    ]
  }

  setOptions(o: Partial<Roi>): Entity2d {
    const update = updateClass<Roi>(
      (x) =>
        new Roi(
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
    return new Roi(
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

  editOnMove(hotZone: RoiZone, drag: Drag): Entity2d {
    const b = boxToDiagonal(this.base.box)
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
            box: new BoxDiagonal(current, b.rightBottom),
          },
        }),
      )
      .with("point2", () =>
        this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.fromValues(b.leftTop[0], current[1]),
              vec2.fromValues(current[0], b.rightBottom[1]),
            ),
          },
        }),
      )
      .with("point3", () =>
        this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(b.leftTop, current),
          },
        }),
      )
      .with("point4", () =>
        this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.fromValues(current[0], b.leftTop[1]),
              vec2.fromValues(b.rightBottom[0], current[1]),
            ),
          },
        }),
      )

      .with("line12", () =>
        this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.fromValues(b.leftTop[0], current[1]),
              b.rightBottom,
            ),
          },
        }),
      )
      .with("line23", () =>
        this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              b.leftTop,
              vec2.fromValues(current[0], b.rightBottom[1]),
            ),
          },
        }),
      )
      .with("line34", () =>
        this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              b.leftTop,
              vec2.fromValues(b.rightBottom[0], current[1]),
            ),
          },
        }),
      )
      .with("line41", () =>
        this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.fromValues(current[0], b.leftTop[1]),
              b.rightBottom,
            ),
          },
        }),
      )
      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))
      .with(P.union("none", "scale"), () => this as Roi)
      .exhaustive()
  }
  drawingStates(): DrawingState[] {
    return ["complete", 0]
  }
  drawOnDown(drag: Drag): Entity2d {
    return this.setOptions({ drawing: 0 })
  }

  drawOnMove(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return match(this.drawing)
      .with(0, () => {
        const box = boxToDiagonal(this.base.box)
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(box.leftTop, d),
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
