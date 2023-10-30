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
} from "./geometry2d-bak/box"
import { Point } from "./geometry2d-bak/point"
import { Line } from "./geometry2d-bak/line"
import { pipe } from "@mobily/ts-belt"
import { fcompose } from "@chongming/fp"
import { BaseModel, GeneralZones, isOnModel } from "./geometry2d-bak/base"
import { Drag } from "./interaction-bak/drag"
import { updateClass } from "./geometry2d-bak/utils"

type FovOtherZone =
  | "point0"
  | "point1"
  | "point2"
  | "point3"
  | "line01"
  | "line12"
  | "line23"
  | "line30"
export type FovZone = FovOtherZone | GeneralZones
export class Fov {
  constructor(
    public readonly box: Box,
    public readonly modelMatix: mat3 = mat3.create(),
    public readonly color: vec4 = vec4.fromValues(0, 128, 0, 1),
  ) {}

  gravitPoint() {
    return match(this.box)
      .with(P.instanceOf(BoxCenterSize), (b) => b.center)
      .with(P.instanceOf(BoxLRTB), (b) => boxLRTBToCenterSize(b).center)
      .with(
        P.instanceOf(BoxDiagonal),
        (b) => pipe(b, boxDiagonalToLRTB, boxLRTBToCenterSize).center,
      )
      .exhaustive()
  }
  getPoints() {
    return match(this.box)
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
      { model: new Point(points[0]!), zone: "point0" },
      { model: new Point(points[1]!), zone: "point1" },
      { model: new Point(points[2]!), zone: "point2" },
      { model: new Point(points[3]!), zone: "point3" },
      { model: new Line(points[0]!, points[1]!), zone: "line01" },
      { model: new Line(points[1]!, points[2]!), zone: "line12" },
      { model: new Line(points[2]!, points[3]!), zone: "line23" },
      { model: new Line(points[3]!, points[0]!), zone: "line30" },
      { model: this.box, zone: "move" },
    ]
  }
  hotZone(p: vec2): FovZone {
    const baseModels = this.baseModels()
    const position = vec2.transformMat3(
      vec2.create(),
      p,
      mat3.invert(mat3.create(), this.modelMatix),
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
      (x) => new Fov(x.box, x.modelMatix, x.color),
    )
    return update(this, o)
  }
  editOnMoveOnMove(drag: Drag) {
    const delta = vec2.sub(vec2.create(), drag.current, drag.last)
    const modelMatix = mat3.translate(mat3.create(), this.modelMatix, delta)
    return this.setOptions({ modelMatix })
  }
  editOnRotationOnMove(drag: Drag) {
    return this
  }
  editOnMove(hotZone: FovZone, drag: Drag): Fov {
    const b = boxToDiagonal(this.box)
    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatix),
    )
    return match(hotZone)
      .with("point0", () =>
        this.setOptions({ box: new BoxDiagonal(current, b.rightBottom) }),
      )
      .with("point1", () =>
        this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(b.leftTop[0], current[1]),
            vec2.fromValues(current[0], b.rightBottom[1]),
          ),
        }),
      )
      .with("point2", () =>
        this.setOptions({ box: new BoxDiagonal(b.leftTop, current) }),
      )
      .with("point3", () =>
        this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(current[0], b.leftTop[1]),
            vec2.fromValues(b.rightBottom[0], current[1]),
          ),
        }),
      )
      .with("line01", () =>
        this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(b.leftTop[0], current[1]),
            b.rightBottom,
          ),
        }),
      )
      .with("line12", () =>
        this.setOptions({
          box: new BoxDiagonal(
            b.leftTop,
            vec2.fromValues(current[0], b.rightBottom[1]),
          ),
        }),
      )
      .with("line23", () =>
        this.setOptions({
          box: new BoxDiagonal(
            b.leftTop,
            vec2.fromValues(b.rightBottom[0], current[1]),
          ),
        }),
      )
      .with("line30", () =>
        this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(current[0], b.leftTop[1]),
            b.rightBottom,
          ),
        }),
      )
      .with("move", () => this.editOnMoveOnMove(drag))
      .with(P.union("none", "rotate", "scale"), () => this as Fov)
      .exhaustive()
  }
}
