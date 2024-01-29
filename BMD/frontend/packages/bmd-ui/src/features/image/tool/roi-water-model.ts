import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { generalPointSize, Point } from "../geometry2d/point"
import { generalLineWidth, Line } from "../geometry2d/line"
import { BaseModel, GeneralZones, getPointRotation } from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import {
  DrawingState,
  Entity2d,
  defaultColor,
  rotate,
  RoiOrthostaticBase,
  EntityOperationMode,
  BaseModelResult,
  RoiWaterModelBase,
} from "./entity2d"

import { vec2ApplyInverMat3, vec2ApplyMat3 } from "./roi"

export type RoiWaterModelZone = string | GeneralZones
export class RoiWaterMdodel extends Entity2d {
  constructor(
    public readonly base: RoiWaterModelBase,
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
    return vec2.create()
  }
  baseModels(
    mode: EntityOperationMode,
    fixedSize: (s: number) => number = (s) => s,
  ): {
    model: BaseModel
    zone: RoiWaterModelZone
    isHiden?: boolean
    group?: RoiWaterModelZone[]
  }[] {
    const points = this.base.spines.flatMap((v, index) => {
      const point1 = {
        model: getPointRotation(
          v.point1,
          v.point2,
          fixedSize(generalPointSize),
        ),
        zone: `rotatePoint${index * 2 + 1}`,
        isHiden: true,
      }
      const point2 = {
        model: getPointRotation(
          v.point2,
          v.point1,
          fixedSize(generalPointSize),
        ),
        zone: `rotatePoint${index * 2 + 2}`,
        isHiden: true,
      }
      return [point1, point2]
    })
    const lines = this.base.spines.map((v, index) => ({
      model: new Line(v.point1, v.point2, fixedSize(generalLineWidth)),
      zone: `line${index}`,
      group: [
        `line${index}`,
        `rotatePoint${index * 2 + 1}`,
        `rotatePoint${index * 2 + 2}`,
      ],
    }))
    const showLines = this.base.spines.flatMap((v, index) => {
      if (index === this.base.spines.length - 1) {
        return []
      }
      if (!this.base.spines[index + 1]) {
        return []
      }
      return [
        {
          model: new Line(
            v.point1,
            this.base.spines[index + 1]!.point1,
            fixedSize(generalLineWidth),
          ),
          zone: `none`,
        },
        {
          model: new Line(
            v.point2,
            this.base.spines[index + 1]!.point2,
            fixedSize(generalLineWidth),
          ),
          zone: `none`,
        },
      ]
    })

    const rotateModels: BaseModelResult[] = [...points]
    const moveModels: BaseModelResult[] = [...lines]
    const shownModels: BaseModelResult[] = [...showLines]
    return match(mode)
      .with("general", () => [...rotateModels, ...moveModels])
      .with("move", () => [
        ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        ...moveModels.map((m) => ({ ...m, isHiden: false })),
      ])
      .with("rotate", () => [
        ...rotateModels.map((m) => ({ ...m, isHiden: false })),
        ...moveModels.map((m) => ({ ...m, zone: "none" })),
      ])
      .with("shown", () => [
        ...shownModels,
        ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        ...moveModels.map((m) => ({ ...m, zone: "none" })),
      ])
      .otherwise(() => [...rotateModels, ...moveModels])
  }

  setOptions(o: Partial<RoiWaterMdodel>) {
    const update = updateClass<RoiWaterMdodel>(
      (x) =>
        new RoiWaterMdodel(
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
    return new RoiWaterMdodel(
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

  editOnMove(hotZone: RoiWaterModelZone, drag: Drag): Entity2d {
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)

    return match(hotZone)
      .with(
        P.when((s) => s.startsWith("line")),
        () => {
          const index = parseInt(
            (hotZone.match(/\d+/g)?.map(Number) || []).join(""),
          )
          const points = this.base.spines.slice()
          const pointsIndex = points[index]!
          const nextPoints = points[index + 1]
          const lastPoints = points[index - 1]

          const p1 = vec2.add(
            vec2.create(),
            pointsIndex.point1!,
            vec2.fromValues(0, delta[1]),
          )
          const p2 = vec2.add(
            vec2.create(),
            pointsIndex.point2!,
            vec2.fromValues(0, delta[1]),
          )

          pointsIndex.point1 = p1
          pointsIndex.point2 = p2

          const currCenter: vec2 = vec2.create()
          vec2.add(currCenter, p1, p2)
          vec2.scale(currCenter, currCenter, 0.5)

          const lastCenter = vec2.create()

          const nextCenter: vec2 = vec2.create()

          if (lastPoints) {
            vec2.add(lastCenter, lastPoints!.point1, lastPoints!.point2)
            vec2.scale(lastCenter, lastCenter, 0.5)
          }
          if (nextPoints) {
            vec2.add(nextCenter, nextPoints!.point1, nextPoints!.point2)
            vec2.scale(nextCenter, nextCenter, 0.5)
          }

          const [min, max] = [
            lastPoints ? lastCenter[1] + 5 : -Infinity,
            nextPoints ? nextCenter[1] - 5 : Infinity,
          ]

          if (nextPoints || lastPoints) {
            const centerY = Math.min(Math.max(currCenter[1], min), max)
            const transformedCenter: vec2 = vec2.fromValues(
              currCenter[0],
              centerY,
            )
            const point1AfterTransform: vec2 = vec2.create()
            const point2AfterTransform: vec2 = vec2.create()
            vec2.sub(point1AfterTransform, p1, currCenter)
            vec2.add(
              point1AfterTransform,
              point1AfterTransform,
              transformedCenter,
            )

            vec2.sub(point2AfterTransform, p2, currCenter)
            vec2.add(
              point2AfterTransform,
              point2AfterTransform,
              transformedCenter,
            )
            pointsIndex.point1 = point1AfterTransform
            pointsIndex.point2 = point2AfterTransform
          }

          return this.setOptions({
            base: {
              ...this.base,
              spines: points,
            },
          })
        },
      )
      .with(
        P.when((s) => s.startsWith("rotatePoint")),
        () => {
          const index = parseInt(
            (hotZone.match(/\d+/g)?.map(Number) || []).join(""),
          )
          const points = this.base.spines.slice()
          const currIndexPoint = points[Math.round(index / 2) - 1]!

          const rotationPoint = vec2.fromValues(
            (currIndexPoint.point1[0] + currIndexPoint.point2[0]) * 0.5,
            (currIndexPoint.point1[1] + currIndexPoint.point2[1]) * 0.5,
          )

          const r = rotate(current, last, rotationPoint)
          currIndexPoint.point1 = vec2ApplyMat3(r)(currIndexPoint.point1)
          currIndexPoint.point2 = vec2ApplyMat3(r)(currIndexPoint.point2)
          return this.setOptions({
            base: {
              ...this.base,
              spines: points,
            },
          })
        },
      )
      .otherwise(() => this as RoiWaterMdodel)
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
