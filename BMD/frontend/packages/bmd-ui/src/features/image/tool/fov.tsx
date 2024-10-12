import { mat3, mat4, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import {
  Box,
  BoxCenterSize,
  BoxDiagonal,
  BoxLRTB,
  boxCenterSizePoints,
  boxDiagonalToLRTB,
  boxLRTBPoints,
  boxLRTBToCenterSize,
  boxToDiagonal,
} from "../geometry2d/box"
import { Point } from "../geometry2d/point"
import { Line } from "../geometry2d/line"
import { pipe } from "@mobily/ts-belt"
import { fcompose } from "@features/inkstone"
import { BaseModel, GeneralZones, isOnModel } from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import { DrawingState, Entity2d, FovBase, defaultColor } from "./entity2d"

type FovOtherZone =
  | "point1"
  | "point2"
  | "point3"
  | "point4"
  | "line12"
  | "line23"
  | "line34"
  | "line41"
export type FovZone = FovOtherZone | GeneralZones
export class Fov extends Entity2d {
  constructor(
    public readonly base: FovBase,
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
    return match(this.base.box)
      .with(P.instanceOf(BoxCenterSize), boxCenterSizePoints)
      .with(P.instanceOf(BoxLRTB), boxLRTBPoints)
      .with(
        P.instanceOf(BoxDiagonal),
        fcompose(boxDiagonalToLRTB, boxLRTBPoints),
      )
      .exhaustive()
  }

  baseModels(): { model: BaseModel; zone: FovZone }[] {
    const points = this.getPoints()
    return [
      { model: new Point(points[0]!), zone: "point1" },
      { model: new Point(points[1]!), zone: "point2" },
      { model: new Point(points[2]!), zone: "point3" },
      { model: new Point(points[3]!), zone: "point4" },
      { model: new Line(points[0]!, points[1]!), zone: "line12" },
      { model: new Line(points[1]!, points[2]!), zone: "line23" },
      { model: new Line(points[2]!, points[3]!), zone: "line34" },
      { model: new Line(points[3]!, points[0]!), zone: "line41" },
      { model: this.base.box, zone: "move" },
    ]
  }
  hotZone(p: vec2): FovZone {
    const baseModels = this.baseModels()
    const position = vec2.transformMat3(
      vec2.create(),
      p,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return baseModels
      .map((m) => ({ isOn: isOnModel(m.model)(position), zone: m.zone }))
      .reduce(
        (pre: FovZone, cur) =>
          pre !== "none" ? pre : cur.isOn ? cur.zone : "none",
        "none",
      )
  }
  setOptions(o: Partial<Fov>) {
    const update = updateClass<Fov>(
      (x) =>
        new Fov(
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
  clone(): Entity2d {
    return new Fov(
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
  editOnMoveOnMove(drag: Drag) {
    const delta = vec2.sub(vec2.create(), drag.current, drag.last)
    const modelMatix = mat3.translate(mat3.create(), this.modelMatrix, delta)
    return this.setOptions({ modelMatrix: modelMatix })
  }

  editOnMove(hotZone: FovZone, drag: Drag): Fov {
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
            name: this.base.name,
            box: new BoxDiagonal(current, b.rightBottom),
          },
        }),
      )
      .with("point2", () =>
        this.setOptions({
          base: {
            name: this.base.name,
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
            name: this.base.name,
            box: new BoxDiagonal(b.leftTop, current),
          },
        }),
      )
      .with("point4", () =>
        this.setOptions({
          base: {
            name: this.base.name,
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
            name: this.base.name,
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
            name: this.base.name,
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
            name: this.base.name,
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
            name: this.base.name,
            box: new BoxDiagonal(
              vec2.fromValues(current[0], b.leftTop[1]),
              b.rightBottom,
            ),
          },
        }),
      )
      .with("move", () => this.editOnMoveOnMove(drag))
      .with(P.union("none", "rotate", "scale"), () => this as Fov)
      .exhaustive()
  }
  drawingStates(): DrawingState[] {
    return ["complete", 0]
  }
  drawOnDown(drag: Drag): Entity2d {
    return this
  }
  drawOnUp(drag: Drag): {
    entity: Entity2d
    hitCancel?: boolean | undefined
  } {
    return { entity: this, hitCancel: false }
  }
  drawOnMove(drag: Drag): Entity2d {
    return this
  }
}
