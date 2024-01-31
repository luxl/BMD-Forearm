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
  boxToCenterSize,
  boxToDiagonal,
  boxToLRTB,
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
  editOnMove(
    hotZone: FovZone,
    drag: Drag,
    // limit: [number, number] = [650, 1950],
    range?: { x: vec2; y: vec2 },
  ): Fov {
    const b = boxToDiagonal(this.box)
    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatix),
    )
    const last = vec2.transformMat3(
      vec2.create(),
      drag.last,
      mat3.invert(mat3.create(), this.modelMatix),
    )
    const delta = vec2.sub(vec2.create(), current, last)

    const yLimit = 1950
    const xLimit = 650

    const [x, y] = range
      ? [
          Math.max(Math.min(current[0], range.x[1]), range.x[0]),
          Math.max(Math.min(current[1], range.y[1]), range.y[0]),
        ]
      : [current[0], current[1]]

    console.log("192", range, x, y, current)
    // const x = Math.max(Math.min(current[0], range.x[1]), range.x[0])
    // const y = Math.max(Math.min(current[0], range.y[1]), range.y[0])
    return match(hotZone)
      .with("point0", () => {
        // const x =
        //   b.rightBottom[0] - current[0] > xLimit
        //     ? b.rightBottom[0] - xLimit
        //     : b.rightBottom[0] - current[0] < 5
        //       ? b.rightBottom[0] - 5
        //       : current[0]
        // const y =
        //   b.rightBottom[1] - current[1] > yLimit
        //     ? b.rightBottom[1] - yLimit
        //     : b.rightBottom[1] - current[1] < 5
        //       ? b.rightBottom[1] - 5
        //       : current[1]

        const x1 =
          b.rightBottom[0] - x > xLimit
            ? b.rightBottom[0] - xLimit
            : b.rightBottom[0] - x < 5
              ? b.rightBottom[0] - 5
              : x
        const y1 =
          b.rightBottom[1] - y > yLimit
            ? b.rightBottom[1] - yLimit
            : b.rightBottom[1] - y < 5
              ? b.rightBottom[1] - 5
              : y

        const leftTop = vec2.fromValues(x1, y1)
        return this.setOptions({ box: new BoxDiagonal(leftTop, b.rightBottom) })
      })
      .with("point1", () => {
        const x1 =
          x - b.leftTop[0] > xLimit
            ? b.leftTop[0] + xLimit
            : x - b.leftTop[0] < 5
              ? b.leftTop[0] + 5
              : x
        const y1 =
          b.rightBottom[1] - y > yLimit
            ? b.rightBottom[1] - yLimit
            : b.rightBottom[1] - y < 5
              ? b.rightBottom[1] - 5
              : y

        return this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(b.leftTop[0], y1),
            vec2.fromValues(x1, b.rightBottom[1]),
          ),
        })
      })
      .with("point2", () => {
        const x1 =
          x - b.leftTop[0] > xLimit
            ? b.leftTop[0] + xLimit
            : x - b.leftTop[0] < 5
              ? b.leftTop[0] + 5
              : x
        const y1 =
          y - b.leftTop[1] > yLimit
            ? b.leftTop[1] + yLimit
            : y - b.leftTop[1] < 5
              ? b.leftTop[1] + 5
              : y

        const rightBottom = vec2.fromValues(x1, y1)
        return this.setOptions({ box: new BoxDiagonal(b.leftTop, rightBottom) })
      })
      .with("point3", () => {
        const x1 =
          b.rightBottom[0] - x > xLimit
            ? b.rightBottom[0] - xLimit
            : b.rightBottom[0] - x < 5
              ? b.rightBottom[0] - 5
              : x
        const y1 =
          y - b.leftTop[1] > yLimit
            ? b.leftTop[1] + yLimit
            : y - b.leftTop[1] < 5
              ? b.leftTop[1] + 5
              : y
        return this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(x1, b.leftTop[1]),
            vec2.fromValues(b.rightBottom[0], y1),
          ),
        })
      })
      .with("line01", () => {
        const y1 =
          b.rightBottom[1] - y > yLimit
            ? b.rightBottom[1] - yLimit
            : b.rightBottom[1] - y < 5
              ? b.rightBottom[1] - 5
              : y
        return this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(b.leftTop[0], y1),
            b.rightBottom,
          ),
        })
      })
      .with("line12", () => {
        const x1 =
          x - b.leftTop[0] > xLimit
            ? b.leftTop[0] + xLimit
            : x - b.leftTop[0] < 5
              ? b.leftTop[0] + 5
              : x
        return this.setOptions({
          box: new BoxDiagonal(
            b.leftTop,
            vec2.fromValues(x1, b.rightBottom[1]),
          ),
        })
      })
      .with("line23", () => {
        const y1 =
          y - b.leftTop[1] > yLimit
            ? b.leftTop[1] + yLimit
            : y - b.leftTop[1] < 5
              ? b.leftTop[1] + 5
              : y
        return this.setOptions({
          box: new BoxDiagonal(
            b.leftTop,
            vec2.fromValues(b.rightBottom[0], y1),
          ),
        })
      })
      .with("line30", () => {
        const x1 =
          b.rightBottom[0] - x > xLimit
            ? b.rightBottom[0] - xLimit
            : b.rightBottom[0] - x < 5
              ? b.rightBottom[0] - 5
              : x
        return this.setOptions({
          box: new BoxDiagonal(
            vec2.fromValues(x1, b.leftTop[1]),
            b.rightBottom,
          ),
        })
      })
      .with("move", () => {
        const lrtb = boxToLRTB(b)
        if (range) {
          switch (true) {
            case lrtb.left + delta[0] < range.x[0]:
            // return this.setOptions({
            //   box: new BoxLRTB(
            //     range.x[0],
            //     lrtb.right,
            //     lrtb.top,
            //     lrtb.bottom,
            //     lrtb.modelMatrix,
            //   ),
            // })
            case lrtb.right + delta[0] > range.x[1]:
            // return this.setOptions({
            //   box: new BoxLRTB(
            //     lrtb.left,
            //     range.x[1],
            //     lrtb.top,
            //     lrtb.bottom,
            //     lrtb.modelMatrix,
            //   ),
            // })
            case lrtb.top + delta[1] < range.y[0]:
            // return this.setOptions({
            //   box: new BoxLRTB(
            //     lrtb.left,
            //     lrtb.right,
            //     range.y[0],
            //     lrtb.bottom,
            //     lrtb.modelMatrix,
            //   ),
            // })
            case lrtb.bottom + delta[1] > range.y[1]:
              // return this.setOptions({
              //   box: new BoxLRTB(
              //     lrtb.left,
              //     lrtb.right,
              //     lrtb.top,
              //     range.y[1],
              //     lrtb.modelMatrix,
              //   ),
              // })
              return this
            default:
              return this.setOptions({
                box: new BoxDiagonal(
                  vec2.add(vec2.create(), b.leftTop, delta),
                  vec2.add(vec2.create(), b.rightBottom, delta),
                  b.modelMatrix,
                ),
              })
          }
        }
        return this.setOptions({
          box: new BoxDiagonal(
            vec2.add(vec2.create(), b.leftTop, delta),
            vec2.add(vec2.create(), b.rightBottom, delta),
            b.modelMatrix,
          ),
        })
      })
      .with(P.union("none", "rotate", "scale"), () => this as Fov)
      .exhaustive()
  }
}
