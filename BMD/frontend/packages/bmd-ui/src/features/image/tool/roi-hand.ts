import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { generalPointSize, Point } from "../geometry2d/point"
import { generalLineWidth, Line } from "../geometry2d/line"
import {
  BaseModel,
  GeneralZones,
  farPoint,
  getPointRotation,
  isOnModel,
  getPoint,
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
  RoiHandBase,
  defaultColor,
  EntityOperationMode,
  BaseModelResult,
} from "./entity2d"
import { BoxLRTB, boxToCenterSize } from "../geometry2d/box"

type RoiHandOtherZone = string
export type RoiHandZone = RoiHandOtherZone | GeneralZones

export class RoiHand extends Entity2d {
  readonly sectorRadius = 50
  readonly name = EntityName.cobeAngle
  constructor(
    public readonly base: RoiHandBase,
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
  getBox() {
    const head = this.base.points[0]

    return this.base.points.reduce(
      (a: BoxLRTB, b: vec2) => {
        const left = a.left < b[0] ? a.left : b[0]
        const right = a.right > b[0] ? a.right : b[0]
        const top = a.top < b[1] ? a.top : b[1]
        const bottom = a.bottom > b[1] ? a.bottom : b[1]
        return new BoxLRTB(left, right, top, bottom)
      },
      head
        ? new BoxLRTB(head[0], head[1], head[0], head[1])
        : new BoxLRTB(0, 0, 0, 0),
    )
  }
  gravitPoint() {
    const box = boxToCenterSize(this.getBox())
    return box.center
  }

  baseModels(
    mode: EntityOperationMode,
    fixedSize: (s: number) => number = (s) => s,
  ): {
    model: BaseModel
    zone: RoiHandZone
    isHiden?: boolean
    group?: RoiHandZone[]
  }[] {
    const hidePoint = true
    const points = this.base.points.map((p, index) => ({
      model: getPoint(p, fixedSize(generalPointSize)),
      zone: `point${index + 1}`,
      isHiden: hidePoint,
    }))
    const lines = this.base.points.map((p, index) => {
      // const i = Math.min(index + 1, this.base.points.length - 1)
      const l = this.base.points.length
      const i = l - 1 === index ? 0 : index + 1
      const line = new Line(
        p,
        this.base.points[i]!,
        fixedSize(generalLineWidth),
      )
      return {
        model: line,
        zone: `line${index + 1}to${i + 1}`,
        isHiden: false,
        group: [
          `point${index + 1}`,
          `point${i + 1}`,
          `line${index + 1}to${i + 1}`,
        ],
      }
    })

    const rotateModels: BaseModelResult[] = []
    const moveModels: BaseModelResult[] = [...points, ...lines]
    const shownModels: BaseModelResult[] = []
    return match(mode)
      .with("general", () => [...rotateModels, ...moveModels])
      .with("move", () => [
        ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        ...moveModels.map((m) => ({ ...m, isHiden: false })),
      ])
      .with("rotate", () => [
        ...rotateModels.map((m) => ({ ...m })),
        ...moveModels.map((m) => ({ ...m, zone: "none", isHiden: false })),
      ])
      .with("shown", () => [
        ...shownModels,
        ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        ...moveModels.map((m) => ({ ...m, zone: "none" })),
      ])
      .otherwise(() => [...rotateModels, ...moveModels])
  }

  setOptions(o: Partial<RoiHand>) {
    const update = updateClass<RoiHand>(
      (x) =>
        new RoiHand(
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
    return new RoiHand(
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

  editOnMove(hotZone: RoiHandZone, drag: Drag): Entity2d {
    const current = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    const last = vec2.transformMat3(
      vec2.create(),
      drag.last,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    const delta = vec2.sub(vec2.create(), current, last)
    return (
      match(hotZone)
        // .with(`point${P.number}`, () => {
        .with(
          P.when((s) => s.slice(0, 5) === "point"),
          () => {
            const index = parseInt(
              (hotZone.match(/\d+/g)?.map(Number) || []).join(""),
            )

            const points = this.base.points.slice()
            console.log(index)
            points[index - 1] = current
            return this.setOptions({
              base: {
                ...this.base,
                points,
              },
            })
          },
        )
        .with(
          P.when((s) => s.slice(0, 4) === "line"),
          () => {
            const [start, end]: [number, number] = (hotZone
              .match(/\d+/g)
              ?.map(Number) as [number, number]) || [0, 0]
            const points = this.base.points.slice()

            points[start - 1] = vec2.add(
              vec2.create(),
              points[start - 1]!,
              delta,
            )
            points[end - 1] = vec2.add(vec2.create(), points[end - 1]!, delta)
            return this.setOptions({
              base: {
                ...this.base,
                points,
              },
            })
          },
        )
        .with("move", () => this.editOnMoveOnMove(drag))
        .with("rotate", () => this.editOnRotationOnMove(drag))
        .with(P.union("none", "scale"), () => this as RoiHand)
        .otherwise(() => this as RoiHand)
    )
  }
  drawingStates(): DrawingState[] {
    return ["complete", 0, 1, 2]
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
          base: {
            ...this.base,
            points: [d],
          },
          drawing: 0,
        }),
      )
      .with(P.number, () => {
        const index = (this.drawing as number) + 1
        const points = this.base.points.slice()
        if (vec2.distance(points[0]!, d) < 10) {
          // points[index + 1] = points[0]!
          return this.setOptions({
            drawing: "complete",
            // base: { ...this.base, points },
          })
        } else {
          points[index + 1] = d
          return this.setOptions({
            base: { ...this.base, points },
            drawing: index,
          })
        }
      })
      .otherwise(() => this.clone())
  }

  drawOnMove(drag: Drag): Entity2d {
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    const points = this.base.points.slice()
    return match(this.drawing)
      .with(P.number, () => {
        const index = this.drawing as number
        points[index + 1] = d
        return this.setOptions({
          base: {
            ...this.base,
            points,
          },
        })
      })
      .otherwise(() => this.clone())
  }

  drawOnUp(drag: Drag): {
    entity: Entity2d
    hitCancel?: boolean | undefined
  } {
    const hotZone = this.hotZone(drag.current)
    const d = vec2.transformMat3(
      vec2.create(),
      drag.current,
      mat3.invert(mat3.create(), this.modelMatrix),
    )
    return match(this.drawing)
      .with(P.number, () => {
        const index = this.drawing as number
        const points = this.base.points.slice()
        if (vec2.distance(points[0]!, d) < 10) {
          // points[index + 1] = points[0]!
          return {
            entity: this.setOptions({
              drawing: "complete",
              // base: { ...this.base, points },
            }),
          }
        } else {
          points[index + 1] = d
          return {
            entity: this.setOptions({
              base: { ...this.base, points },
              drawing: index,
            }),
          }
        }
      })
      .otherwise(() => ({ entity: this.clone() }))
  }
}
