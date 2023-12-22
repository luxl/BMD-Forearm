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
  RoiOrthopedicKneeBase,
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
  BoxCenterSize,
  BoxDiagonal,
  boxPoints,
  boxToCenterSize,
  boxToDiagonal,
  modifyBoxModelMatrix,
} from "@features/image/geometry2d/box.ts"

export type RoiOrthopedicKneeZone = string | GeneralZones
export class RoiOrthopedicKnee extends Entity2d {
  constructor(
    public readonly base: RoiOrthopedicKneeBase,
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
    zone: RoiOrthopedicKneeZone
    isHiden?: boolean
  }[] {
    const box = boxToDiagonal(this.base.box)
    const bPoints = boxPoints(box)

    const isHiden = true
    const rotateModels: BaseModelResult[] = [
      {
        model: getPointRotation(
          bPoints[0],
          bPoints[1],
          fixedSize(generalPointSize),
        ),
        zone: "boxPointRotate",
        isHiden,
      },
      {
        model: getPointRotation(
          bPoints[1],
          bPoints[1],
          fixedSize(generalPointSize),
        ),
        zone: "boxPointRotate",
        isHiden,
      },
      {
        model: getPointRotation(
          bPoints[2],
          bPoints[1],
          fixedSize(generalPointSize),
        ),
        zone: "boxPointRotate",
        isHiden,
      },
      {
        model: getPointRotation(
          bPoints[3],
          bPoints[1],
          fixedSize(generalPointSize),
        ),
        zone: "boxPointRotate",
        isHiden,
      },
    ]
    const moveModels: BaseModelResult[] = [
      {
        model: box,
        zone: "boxMove",
        group: [
          "boxMove",
          "boxPointRotate",
          "boxPoint1",
          "boxPoint2",
          "boxPoint3",
          "boxPoint4",
        ],
      },

      {
        model: getPoint(bPoints[0], fixedSize(generalPointSize)),
        zone: "boxPoint1",
        isHiden,
      },
      {
        model: getPoint(bPoints[1], fixedSize(generalPointSize)),
        zone: "boxPoint2",
        isHiden,
      },
      {
        model: getPoint(bPoints[2], fixedSize(generalPointSize)),
        zone: "boxPoint3",
        isHiden,
      },
      {
        model: getPoint(bPoints[3], fixedSize(generalPointSize)),
        zone: "boxPoint4",
        isHiden,
      },
    ]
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
      .otherwise(() => [...rotateModels, ...moveModels])
  }

  setOptions(o: Partial<RoiOrthopedicKnee>) {
    const update = updateClass<RoiOrthopedicKnee>(
      (x) =>
        new RoiOrthopedicKnee(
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
    return new RoiOrthopedicKnee(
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

  editOnMove(hotZone: RoiOrthopedicKneeZone, drag: Drag): Entity2d {
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)
    const box = boxToDiagonal(this.base.box)

    const boxCurrent = vec2ApplyInverMat3(box.modelMatrix)(current)
    const boxLast = vec2ApplyInverMat3(box.modelMatrix)(last)
    const boxDelta = vec2.sub(vec2.create(), boxCurrent, boxLast)

    return match(hotZone)
      .with("boxMove", () => {
        const newModelMatrix = mat3.mul(
          mat3.create(),
          mat3.fromTranslation(mat3.create(), delta),
          this.base.box.modelMatrix,
        )
        return this.setOptions({
          base: {
            ...this.base,
            box: modifyBoxModelMatrix((m) => newModelMatrix)(box),
          },
        })
      })

      .with("boxPoint1", () => {
        const currPoint = boxPoint1Limit(box, boxDelta)
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(currPoint, box.rightBottom, box.modelMatrix),
          },
        })
      })
      .with("boxPoint2", () => {
        const currPoint = boxPoint2Limit(box, boxDelta)
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.fromValues(box.leftTop[0], currPoint[1]),
              vec2.fromValues(currPoint[0], box.rightBottom[1]),
              box.modelMatrix,
            ),
          },
        })
      })
      .with("boxPoint3", () => {
        const currPoint = boxPoint3Limit(box, boxDelta)
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(box.leftTop, currPoint, box.modelMatrix),
          },
        })
      })
      .with("boxPoint4", () => {
        const currPoint = boxPoint4Limit(box, boxDelta)
        return this.setOptions({
          base: {
            ...this.base,
            box: new BoxDiagonal(
              vec2.fromValues(currPoint[0], box.leftTop[1]),
              vec2.fromValues(box.rightBottom[0], currPoint[1]),
              box.modelMatrix,
            ),
          },
        })
      })
      .with("boxPointRotate", () => {
        const rotationPoint = vec2ApplyMat3(this.base.box.modelMatrix)(
          boxToCenterSize(this.base.box).center,
        )
        const r = rotate(current, last, rotationPoint)
        const newModelMatrix = mat3.mul(
          mat3.create(),
          r,
          this.base.box.modelMatrix,
        )
        return this.setOptions({
          base: {
            ...this.base,
            box: modifyBoxModelMatrix((m) => newModelMatrix)(box),
          },
        })
      })

      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))

      .otherwise(() => this as RoiOrthopedicKnee)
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
