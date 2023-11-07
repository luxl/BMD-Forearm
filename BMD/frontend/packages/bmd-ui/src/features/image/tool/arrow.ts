import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { Point } from "../geometry2d/point"
import { Line } from "../geometry2d/line"
import { BaseModel, GeneralZones, getPointRotation } from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import {
  ArrowLineBase,
  DrawingState,
  Entity2d,
  MeasurelineBase,
  defaultColor,
} from "./entity2d"

type ArrowOtherZone = "point1" | "point2"
export type ArrowZone = ArrowOtherZone | GeneralZones
export class Arrow extends Entity2d {
  constructor(
    public readonly base: ArrowLineBase,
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

  calculateArrowCapPoints(p1: vec2, p2: vec2): [vec2, vec2] {
    const p3 = vec2.clone(p2)
    const p4 = vec2.clone(p2)

    // 计算 p2p1 的向量
    const p2p1: vec2 = vec2.subtract(vec2.create(), p1, p2)

    const direction = vec2.normalize(vec2.create(), p2p1)
    // 计算 p2p1 的垂直向量
    const perpendicular: vec2 = vec2.normalize(
      vec2.create(),
      vec2.fromValues(-p2p1[1], p2p1[0])
    )

    // 将 p3 沿着 p2p1 的垂直方向移动 10 个单位
    vec2.add(p3, p3, vec2.scale(vec2.create(), perpendicular, 10))
    vec2.add(p4, p4, vec2.scale(vec2.create(), perpendicular, -10))

    // 将 p3 沿着 p2p1 方向移动 5 个单位
    vec2.add(p3, p3, vec2.scale(vec2.create(), direction, 10))
    vec2.add(p4, p4, vec2.scale(vec2.create(), direction, 10))

    return [p3, p4]
  }

  getArrow(p1: vec2, p2: vec2) {
    const [p3, p4] = this.calculateArrowCapPoints(p1, p2)
    const lineLeft = new Line(p3, p2)
    const lineRight = new Line(p4, p2)
    return { lineLeft, lineRight }
  }

  gravitPoint() {
    return vec2.multiply(
      vec2.create(),
      vec2.fromValues(0.5, 0.5),
      vec2.add(vec2.create(), this.base.point1, this.base.point2)
    )
  }

  baseModels(): { model: BaseModel; zone: ArrowZone }[] {
    const { lineLeft, lineRight } = this.getArrow(
      this.base.point1,
      this.base.point2
    )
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
      { model: lineLeft, zone: "move" },
      { model: lineRight, zone: "move" },
      { model: new Line(this.base.point1, this.base.point2), zone: "move" },
    ]
  }

  setOptions(o: Partial<Arrow>) {
    const update = updateClass<Arrow>(
      (x) =>
        new Arrow(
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
    return new Arrow(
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

  editOnMove(hotZone: ArrowZone, drag: Drag): Entity2d {
    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix)
    )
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

      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))
      .with(P.union("none", "scale"), () => this as Arrow)
      .exhaustive()
  }
  drawingStates(): DrawingState[] {
    return ["complete", 0]
  }
  drawOnDown(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix)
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
      mat3.invert(mat3.create(), this.modelMatrix)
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
