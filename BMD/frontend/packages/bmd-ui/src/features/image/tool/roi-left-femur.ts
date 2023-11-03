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
  RoiLeftFemurBase,
  defaultColor,
} from "./entity2d"

type RoiLeftFemurOtherZone = "point1" | "point2"
export type RoiLeftFemurZone = RoiLeftFemurOtherZone | GeneralZones
export class RoiLeftFemur extends Entity2d {
  constructor(
    public readonly base: RoiLeftFemurBase,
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
    const p1 = this.base.editableFemoraShaftCentralLine.point1
    const p2 = this.base.editableFemoraShaftCentralLine.point2
    return vec2.multiply(
      vec2.create(),
      vec2.fromValues(0.5, 0.5),
      vec2.add(vec2.create(), p1, p2),
    )
  }

  baseModels(): { model: BaseModel; zone: RoiLeftFemurZone }[] {
    const circle = this.base.editableNeckHead.editableFemoraHeadCircle
    return [
      {
        model: new Point(
          circle.position,
          { start: 0, end: circle.radius },
          { start: 0, end: circle.radius },
        ),
        zone: "move",
      },
      // { model: new Point(this.base.point2), zone: "point2" },
      // {
      //   model: getPointRotation(this.base.point1, this.base.point2),
      //   zone: "rotate",
      // },
      // {
      //   model: getPointRotation(this.base.point2, this.base.point1),
      //   zone: "rotate",
      // },
      // { model: new Line(this.base.point1, this.base.point2), zone: "move" },
    ]
  }

  setOptions(o: Partial<RoiLeftFemur>) {
    const update = updateClass<RoiLeftFemur>(
      (x) =>
        new RoiLeftFemur(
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
    return new RoiLeftFemur(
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

  editOnMove(hotZone: RoiLeftFemurZone, drag: Drag): Entity2d {
    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return (
      match(hotZone)
        // .with("point1", () =>
        //   this.setOptions({
        //     base: {
        //       ...this.base,
        //       point1: current,
        //     },
        //   }),
        // )
        // .with("point2", () =>
        //   this.setOptions({
        //     base: {
        //       ...this.base,
        //       point2: current,
        //     },
        //   }),
        // )

        .with("move", () => this.editOnMoveOnMove(drag))
        .with("rotate", () => this.editOnRotationOnMove(drag))
        .with(P.union("none", "scale"), () => this as RoiLeftFemur)
        .otherwise(() => this)

      // .exhaustive()
    )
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
