import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { generalPointSize, Point } from "../geometry2d/point"
import { Line } from "../geometry2d/line"
import {
  BaseModel,
  GeneralZones,
  getPoint,
  getPointRotation,
} from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import {
  DrawingState,
  Entity2d,
  defaultColor,
  rotate,
  RoiOrthopedicHipBase,
  BaseModelResult,
  EntityOperationMode,
} from "./entity2d"

import {
  boxPoint1Limit,
  boxPoint2Limit,
  boxPoint3Limit,
  boxPoint4Limit,
  vec2ApplyInverMat3,
  vec2ApplyMat3,
} from "./roi"
import {
  Box,
  BoxCenterSize,
  BoxDiagonal,
  boxPoints,
  boxToCenterSize,
  boxToDiagonal,
  calcRotationCenter,
  modifyBoxModelMatrix,
} from "@features/image/geometry2d/box.ts"
import { RoiOrthostaticZone } from "@features/image/tool/roi-orthostatic-spine.ts"

export type RoiOrthopedicHipZone = string | GeneralZones
export class RoiOrthopedicHip extends Entity2d {
  constructor(
    public readonly base: RoiOrthopedicHipBase,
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
    zone: RoiOrthopedicHipZone
    isHiden?: boolean
    group?: RoiOrthostaticZone[]
  }[] {
    const isHiden = true
    const points = this.base.boxes
      .map((currBox, index) => boxPoints(currBox))
      .flatMap((item, pIndex) => {
        return item.map((elm, idx) => ({
          model: getPoint(elm, fixedSize(generalPointSize)),
          zone: `scaleBox${pIndex}_point${idx}`,
          isHiden,
        }))
      })

    const moveBoxes = this.base.boxes.map((currBox, index) => {
      const zoneStr = boxPoints(currBox).flatMap((_, idx) => [
        `rotateBox${index}_point${idx}`,
        `scaleBox${index}_point${idx}`,
      ])
      return {
        model: boxToDiagonal(currBox),
        zone: `moveBox${index}`,
        group: [`moveBox${index}`, ...zoneStr],
      }
    })

    const rotateBoxes = this.base.boxes
      .map((currBox, index) => boxPoints(currBox))
      .flatMap((item, pIndex) => {
        return item.map((elm, idx) => ({
          model: getPointRotation(elm, elm, fixedSize(generalPointSize)),
          zone: `rotateBox${pIndex}_point${idx}`,
          isHiden,
        }))
      })

    const rotateModels: BaseModelResult[] = [...rotateBoxes]
    const moveModels: BaseModelResult[] = [...points, ...moveBoxes]
    const moveAllModels: BaseModelResult[] = moveBoxes.map((i) => ({
      ...i,
      zone: "moveAll",
    }))
    const shownModels: BaseModelResult[] = []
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
      .with("moveAll", () => [
        ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        ...moveModels.map((m) => ({ ...m, zone: "none" })),
        ...moveAllModels,
      ])
      .exhaustive()
  }

  setOptions(o: Partial<RoiOrthopedicHip>) {
    const update = updateClass<RoiOrthopedicHip>(
      (x) =>
        new RoiOrthopedicHip(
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
    return new RoiOrthopedicHip(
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

  isRectOverlap(rect1: Box, rect2: Box): boolean {
    const A = boxPoints(rect1)
    const B = boxPoints(rect2)

    // 计算 A 和 B 在 x 轴和 y 轴上的投影区间
    const Ax = [A[0][0], A[1][0], A[2][0], A[3][0]]
    const Ay = [A[0][1], A[1][1], A[2][1], A[3][1]]
    const Bx = [B[0][0], B[1][0], B[2][0], B[3][0]]
    const By = [B[0][1], B[1][1], B[2][1], B[3][1]]
    const projAx = vec2.fromValues(Math.min(...Ax), Math.max(...Ax))
    const projAy = vec2.fromValues(Math.min(...Ay), Math.max(...Ay))
    const projBx = vec2.fromValues(Math.min(...Bx), Math.max(...Bx))
    const projBy = vec2.fromValues(Math.min(...By), Math.max(...By))

    // 比较投影区间是否重叠
    const overlapX = projAx[1] >= projBx[0] && projAx[0] <= projBx[1]
    const overlapY = projAy[1] >= projBy[0] && projAy[0] <= projBy[1]
    return overlapX && overlapY
  }

  isPointInRect(rect: vec2[], point: vec2): boolean {
    const ab = vec2.create()
    const bc = vec2.create()
    const ap = vec2.create()
    const bp = vec2.create()

    vec2.sub(ab, rect[1]!, rect[0]!)
    vec2.sub(bc, rect[2]!, rect[1]!)
    vec2.sub(ap, point, rect[0]!)
    vec2.sub(bp, point, rect[1]!)

    const dotABAP = vec2.dot(ab, ap)
    const dotABAB = vec2.dot(ab, ab)
    const dotBCBP = vec2.dot(bc, bp)
    const dotBCBC = vec2.dot(bc, bc)

    return (
      0 <= dotABAP && dotABAP <= dotABAB && 0 <= dotBCBP && dotBCBP <= dotBCBC
    )
  }

  editOnMove(hotZone: RoiOrthopedicHipZone, drag: Drag): Entity2d {
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)

    const str = hotZone.split("_")
    const boxIndex = parseInt(str[0]?.charAt(str[0].length - 1)!)
    const pointIndex = parseInt(str[1]?.charAt(str[1].length - 1)!)

    return match(hotZone)
      .with(
        P.when((s) => s.startsWith("scaleBox")),
        () => {
          const newBoxes = this.base.boxes.map((b, idx) => {
            const box = boxToDiagonal(b)
            const boxCurrent = vec2ApplyInverMat3(b.modelMatrix)(current)
            const boxLast = vec2ApplyInverMat3(b.modelMatrix)(last)
            const boxDelta = vec2.sub(vec2.create(), boxCurrent, boxLast)
            return match(pointIndex)
              .with(0, () => {
                const currPoint = boxPoint1Limit(box, boxDelta)
                return idx === boxIndex
                  ? new BoxDiagonal(currPoint, box.rightBottom, box.modelMatrix)
                  : b
              })
              .with(1, () => {
                const currPoint = boxPoint2Limit(box, boxDelta)
                return idx === boxIndex
                  ? new BoxDiagonal(
                      vec2.fromValues(box.leftTop[0], currPoint[1]),
                      vec2.fromValues(currPoint[0], box.rightBottom[1]),
                      box.modelMatrix,
                    )
                  : b
              })
              .with(2, () => {
                const currPoint = boxPoint3Limit(box, boxDelta)

                return idx === boxIndex
                  ? new BoxDiagonal(box.leftTop, currPoint, box.modelMatrix)
                  : b
              })
              .with(3, () => {
                const currPoint = boxPoint4Limit(box, boxDelta)

                return idx === boxIndex
                  ? new BoxDiagonal(
                      vec2.fromValues(currPoint[0], box.leftTop[1]),
                      vec2.fromValues(box.rightBottom[0], currPoint[1]),
                      box.modelMatrix,
                    )
                  : b
              })
              .otherwise(() => b)
          })

          return this.setOptions({
            base: {
              ...this.base,
              boxes: newBoxes,
            },
          })
        },
      )
      .with(
        P.when((s) => s.startsWith("moveBox")),
        () => {
          const newBoxes = this.base.boxes.map((item, idx) => {
            if (idx === boxIndex) {
              const newModelMatrix = mat3.mul(
                mat3.create(),
                mat3.fromTranslation(mat3.create(), delta),
                item.modelMatrix,
              )
              const currBox = boxToDiagonal(item)

              return modifyBoxModelMatrix((m) => newModelMatrix)(currBox)
            }
            return item
          })

          return this.setOptions({
            base: {
              ...this.base,
              boxes: newBoxes,
            },
          })
        },
      )
      .with(
        P.when((s) => s.startsWith("rotateBox")),
        () => {
          const newBoxes = this.base.boxes.map((item, idx) => {
            if (idx === boxIndex) {
              const rotationPoint = calcRotationCenter(...boxPoints(item))
              const affine = rotate(current, last, rotationPoint)
              const newModelMatrix = mat3.multiply(
                mat3.create(),
                affine,
                item.modelMatrix,
              )
              const currBox = boxToDiagonal(item)

              return modifyBoxModelMatrix((m) => newModelMatrix)(currBox)
            }
            return item
          })
          return this.setOptions({
            base: {
              ...this.base,
              boxes: newBoxes,
            },
          })
        },
      )

      .with("moveAll", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))

      .otherwise(() => this as RoiOrthopedicHip)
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
