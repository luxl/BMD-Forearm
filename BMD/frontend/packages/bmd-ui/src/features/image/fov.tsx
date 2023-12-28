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
} from "./geometry2d/box"
import { Point, generalPointSize } from "./geometry2d/point"
import { Line, generalLineWidth } from "./geometry2d/line"
import { pipe } from "@mobily/ts-belt"
import { fcompose } from "@chongming/fp"
import { BaseModel, GeneralZones, isOnModel } from "./geometry2d/base"
import { updateClass } from "./geometry2d/utils"
import { Drag } from "./geometry2d/drag"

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
      .with({ tag: "centerSize" }, (b) => b.center)
      .with({ tag: "lrtb" }, (b) => boxLRTBToCenterSize(b).center)
      .with(
        { tag: "diagonal" },
        (b) => pipe(b, boxDiagonalToLRTB, boxLRTBToCenterSize).center,
      )
      .exhaustive()
  }
  getPoints() {
    return match(this.box)
      .with({ tag: "centerSize" }, boxCenterSizePoints)
      .with({ tag: "lrtb" }, boxLRTBPoints)
      .with({ tag: "diagonal" }, fcompose(boxDiagonalToLRTB, boxLRTBPoints))
      .exhaustive()
  }

  baseModels(
    fixedSize: (s: number) => number = (s) => s,
  ): { model: BaseModel; zone: FovZone }[] {
    const points = this.getPoints()
    return [
      {
        model: new Point(
          points[0]!,
          false,
          {
            start: 0,
            end: fixedSize(generalPointSize),
          },
          {
            start: 0,
            end: fixedSize(generalPointSize),
          },
        ),
        zone: "point0",
      },
      {
        model: new Point(
          points[1]!,
          false,
          {
            start: 0,
            end: fixedSize(generalPointSize),
          },
          {
            start: 0,
            end: fixedSize(generalPointSize),
          },
        ),
        zone: "point1",
      },
      {
        model: new Point(
          points[2]!,
          false,
          {
            start: 0,
            end: fixedSize(generalPointSize),
          },
          {
            start: 0,
            end: fixedSize(generalPointSize),
          },
        ),
        zone: "point2",
      },
      {
        model: new Point(
          points[3]!,
          false,
          {
            start: 0,
            end: fixedSize(generalPointSize),
          },
          {
            start: 0,
            end: fixedSize(generalPointSize),
          },
        ),
        zone: "point3",
      },
      {
        model: new Line(points[0]!, points[1]!, fixedSize(generalLineWidth)),
        zone: "line01",
      },
      {
        model: new Line(points[1]!, points[2]!, fixedSize(generalLineWidth)),
        zone: "line12",
      },
      {
        model: new Line(points[2]!, points[3]!, fixedSize(generalLineWidth)),
        zone: "line23",
      },
      {
        model: new Line(points[3]!, points[0]!, fixedSize(generalLineWidth)),
        zone: "line30",
      },
      { model: this.box, zone: "move" },
    ]
  }
  hotZone(p: vec2, fixedSize: (s: number) => number = (s) => s): FovZone {
    const baseModels = this.baseModels(fixedSize)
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
    const yLimit = 1950
    const xLimit = 650
    return match(hotZone)
      .with("point0", () => {
        const x =
          b.rightBottom[0] - current[0] > xLimit
            ? b.rightBottom[0] - xLimit
            : b.rightBottom[0] - current[0] < 5
              ? b.rightBottom[0] - 5
              : current[0]
        const y =
          b.rightBottom[1] - current[1] > yLimit
            ? b.rightBottom[1] - yLimit
            : b.rightBottom[1] - current[1] < 5
              ? b.rightBottom[1] - 5
              : current[1]

        const leftTop = vec2.fromValues(x, y)
        return this.setOptions({ box: new BoxDiagonal(leftTop, b.rightBottom) })
      })
      .with("point1", () => {
        const x =
          current[0] - b.leftTop[0] > xLimit
            ? b.leftTop[0] + xLimit
            : current[0] - b.leftTop[0] < 5
              ? b.leftTop[0] + 5
              : current[0]
        const y =
          b.rightBottom[1] - current[1] > yLimit
            ? b.rightBottom[1] - yLimit
            : b.rightBottom[1] - current[1] < 5
              ? b.rightBottom[1] - 5
              : current[1]

        return this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(b.leftTop[0], y),
            vec2.fromValues(x, b.rightBottom[1]),
          ),
        })
      })
      .with("point2", () => {
        const x =
          current[0] - b.leftTop[0] > xLimit
            ? b.leftTop[0] + xLimit
            : current[0] - b.leftTop[0] < 5
              ? b.leftTop[0] + 5
              : current[0]
        const y =
          current[1] - b.leftTop[1] > yLimit
            ? b.leftTop[1] + yLimit
            : current[1] - b.leftTop[1] < 5
              ? b.leftTop[1] + 5
              : current[1]

        const rightBottom = vec2.fromValues(x, y)
        return this.setOptions({ box: new BoxDiagonal(b.leftTop, rightBottom) })
      })
      .with("point3", () => {
        const x =
          b.rightBottom[0] - current[0] > xLimit
            ? b.rightBottom[0] - xLimit
            : b.rightBottom[0] - current[0] < 5
              ? b.rightBottom[0] - 5
              : current[0]
        const y =
          current[1] - b.leftTop[1] > yLimit
            ? b.leftTop[1] + yLimit
            : current[1] - b.leftTop[1] < 5
              ? b.leftTop[1] + 5
              : current[1]
        return this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(x, b.leftTop[1]),
            vec2.fromValues(b.rightBottom[0], y),
          ),
        })
      })
      .with("line01", () => {
        const y =
          b.rightBottom[1] - current[1] > yLimit
            ? b.rightBottom[1] - yLimit
            : b.rightBottom[1] - current[1] < 5
              ? b.rightBottom[1] - 5
              : current[1]
        return this.setOptions({
          box: new BoxDiagonal(vec2.fromValues(b.leftTop[0], y), b.rightBottom),
        })
      })
      .with("line12", () => {
        const x =
          current[0] - b.leftTop[0] > xLimit
            ? b.leftTop[0] + xLimit
            : current[0] - b.leftTop[0] < 5
              ? b.leftTop[0] + 5
              : current[0]
        return this.setOptions({
          box: new BoxDiagonal(b.leftTop, vec2.fromValues(x, b.rightBottom[1])),
        })
      })
      .with("line23", () => {
        const y =
          current[1] - b.leftTop[1] > yLimit
            ? b.leftTop[1] + yLimit
            : current[1] - b.leftTop[1] < 5
              ? b.leftTop[1] + 5
              : current[1]
        return this.setOptions({
          box: new BoxDiagonal(b.leftTop, vec2.fromValues(b.rightBottom[0], y)),
        })
      })
      .with("line30", () => {
        const x =
          b.rightBottom[0] - current[0] > xLimit
            ? b.rightBottom[0] - xLimit
            : b.rightBottom[0] - current[0] < 5
              ? b.rightBottom[0] - 5
              : current[0]
        return this.setOptions({
          box: new BoxDiagonal(vec2.fromValues(x, b.leftTop[1]), b.rightBottom),
        })
      })
      .with("move", () => this.editOnMoveOnMove(drag))
      .with(P.union("none", "rotate", "scale"), () => this as Fov)
      .exhaustive()
  }
}
