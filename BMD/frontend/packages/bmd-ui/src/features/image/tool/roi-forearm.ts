import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { generalPointSize, hotZoneSize } from "../geometry2d/point"
import { generalLineWidth, Line } from "../geometry2d/line"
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
  RoiForearmBase,
  EntityOperationMode,
  BaseModelResult,
} from "./entity2d"

import {
  fourPointsToBox,
  fourPointsToBoxByOrder,
  vec2ApplyInverMat3,
  vec2ApplyMat3,
} from "./roi"
import {
  BoxDiagonal,
  boxPoints,
  boxToDiagonal,
  calcRotationCenter,
  modifyBoxModelMatrix,
} from "@features/image/geometry2d/box.ts"
import { RoiOrthostaticZone } from "@features/image/tool/roi-orthostatic-spine.ts"
import { orientation } from "../math"
import { point } from "@cornerstonejs/tools/dist/types/utilities/math"

export type RoiForearmZone = string | GeneralZones
export class RoiForearm extends Entity2d {
  constructor(
    public readonly base: RoiForearmBase,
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
    zone: RoiForearmZone
    isHiden?: boolean
    group?: RoiOrthostaticZone[]
  }[] {
    const udBox0 = boxToDiagonal(this.base.ud)

    const udPointsO = boxPoints(udBox0)

    const udPoints = sortForearmVec2([
      this.base.topLine.point1,
      this.base.topLine.point2,
    ])(udPointsO)
    const udBox = boxToDiagonal(
      fourPointsToBoxByOrder(pointsToRect(udPoints))(
        sortForearm2([this.base.topLine.point1, this.base.topLine.point2]),
      ),
    )

    // console.log("69", udBox, udPointsO, udPoints)

    const rectBox0 = boxToDiagonal(this.base.rect33)

    const rectPoints0 = boxPoints(rectBox0)
    const rectPoints = sortForearmVec2([
      this.base.topLine.point1,
      this.base.topLine.point2,
    ])(rectPoints0)
    const rectBox = boxToDiagonal(
      fourPointsToBoxByOrder(pointsToRect(rectPoints))(
        sortForearm2([this.base.topLine.point1, this.base.topLine.point2]),
      ),
    )

    const isHiden = true
    const pointSize = generalPointSize
    const rotateShowModels: BaseModelResult[] = [
      {
        model: getPointRotation(
          this.base.topLine.point1,
          this.base.topLine.point2,
          fixedSize(pointSize),
        ),
        zone: "topLineRotate",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.topLine.point2,
          this.base.topLine.point1,
          fixedSize(pointSize),
        ),
        zone: "topLineRotate",
        isHiden,
      },
      {
        model: getPointRotation(udPoints[0], udPoints[1], fixedSize(pointSize)),
        zone: "udRotate1",
        isHiden,
      },

      {
        model: getPointRotation(udPoints[3], udPoints[0], fixedSize(pointSize)),
        zone: "udRotate2",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.udDividingLine.point1,
          this.base.udDividingLine.point2,
          fixedSize(pointSize),
        ),
        zone: "udRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.udDividingLine.point2,
          this.base.udDividingLine.point1,
          fixedSize(pointSize),
        ),
        zone: "udRotate1",
        isHiden,
      },
      {
        model: getPointRotation(udPoints[1], udPoints[2], fixedSize(pointSize)),
        zone: "udRotate1",
        isHiden,
      },
      {
        model: getPointRotation(udPoints[2], udPoints[3], fixedSize(pointSize)),
        zone: "udRotate2",
        isHiden,
      },
      {
        model: getPointRotation(
          rectPoints[0],
          rectPoints[1],
          fixedSize(pointSize),
        ),
        zone: "rectRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          rectPoints[3],
          rectPoints[0],
          fixedSize(pointSize),
        ),
        zone: "rectRotate2",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.rect33DividingLine.point1,
          this.base.rect33DividingLine.point2,
          fixedSize(pointSize),
        ),
        zone: "rectRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.rect33DividingLine.point2,
          this.base.rect33DividingLine.point1,
          fixedSize(pointSize),
        ),
        zone: "rectRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          rectPoints[1],
          rectPoints[2],
          fixedSize(pointSize),
        ),
        zone: "rectRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          rectPoints[2],
          rectPoints[3],
          fixedSize(pointSize),
        ),
        zone: "rectRotate2",
        isHiden,
      },
    ]

    const notShownPointSize = generalPointSize + hotZoneSize
    const notShownLineWidth = generalLineWidth + hotZoneSize * 2

    const rotateModels: BaseModelResult[] = [
      {
        model: getPointRotation(
          this.base.topLine.point1,
          this.base.topLine.point2,
          fixedSize(notShownPointSize),
        ),
        zone: "topLineRotate",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.topLine.point2,
          this.base.topLine.point1,
          fixedSize(notShownPointSize),
        ),
        zone: "topLineRotate",
        isHiden,
      },
      {
        model: getPointRotation(
          udPoints[0],
          udPoints[1],
          fixedSize(notShownPointSize),
        ),
        zone: "udRotate1",
        isHiden,
      },

      {
        model: getPointRotation(
          udPoints[3],
          udPoints[0],
          fixedSize(notShownPointSize),
        ),
        zone: "udRotate2",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.udDividingLine.point1,
          this.base.udDividingLine.point2,
          fixedSize(notShownPointSize),
        ),
        zone: "udRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.udDividingLine.point2,
          this.base.udDividingLine.point1,
          fixedSize(notShownPointSize),
        ),
        zone: "udRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          udPoints[1],
          udPoints[2],
          fixedSize(notShownPointSize),
        ),
        zone: "udRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          udPoints[2],
          udPoints[3],
          fixedSize(notShownPointSize),
        ),
        zone: "udRotate2",
        isHiden,
      },
      {
        model: getPointRotation(
          rectPoints[0],
          rectPoints[1],
          fixedSize(notShownPointSize),
        ),
        zone: "rectRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          rectPoints[3],
          rectPoints[0],
          fixedSize(notShownPointSize),
        ),
        zone: "rectRotate2",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.rect33DividingLine.point1,
          this.base.rect33DividingLine.point2,
          fixedSize(notShownPointSize),
        ),
        zone: "rectRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          this.base.rect33DividingLine.point2,
          this.base.rect33DividingLine.point1,
          fixedSize(notShownPointSize),
        ),
        zone: "rectRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          rectPoints[1],
          rectPoints[2],
          fixedSize(notShownPointSize),
        ),
        zone: "rectRotate1",
        isHiden,
      },
      {
        model: getPointRotation(
          rectPoints[2],
          rectPoints[3],
          fixedSize(notShownPointSize),
        ),
        zone: "rectRotate2",
        isHiden,
      },
    ]

    const extraMoveLine = {
      model: new Line(
        this.base.topLine.point1,
        this.base.topLine.point2,
        fixedSize(generalLineWidth + hotZoneSize * 2),
      ),
      zone: "move",
      group: ["move", "topLineRotate"],
      isHiden,
    }
    const moveShownModels: BaseModelResult[] = [
      {
        model: getPoint(udPoints[0], fixedSize(pointSize)),
        zone: "udPoint1",
        isHiden,
      },
      {
        model: getPoint(udPoints[1], fixedSize(pointSize)),
        zone: "udPoint2",
        isHiden,
      },
      {
        model: getPoint(udPoints[2], fixedSize(pointSize)),
        zone: "udPoint3",
        isHiden,
      },
      {
        model: getPoint(udPoints[3], fixedSize(pointSize)),
        zone: "udPoint4",
        isHiden,
      },
      {
        model: new Line(
          this.base.udDividingLine.point1,
          this.base.udDividingLine.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "udDividingLineMove",
        group: [
          "udDividingLineMove",
          "udBoxMove",
          "udPoint1",
          "udPoint2",
          "udPoint3",
          "udPoint4",
        ],
      },
      {
        model: getPoint(rectPoints[0], fixedSize(pointSize)),
        zone: "rectPoint1",
        isHiden,
      },
      {
        model: getPoint(rectPoints[1], fixedSize(pointSize)),
        zone: "rectPoint2",
        isHiden,
      },
      {
        model: getPoint(rectPoints[2], fixedSize(pointSize)),
        zone: "rectPoint3",
        isHiden,
      },
      {
        model: getPoint(rectPoints[3], fixedSize(pointSize)),
        zone: "rectPoint4",
        isHiden,
      },
      {
        model: new Line(
          this.base.rect33DividingLine.point1,
          this.base.rect33DividingLine.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "rectDividingLineMove",
        group: [
          "rectDividingLineMove",
          "rectBoxMove",
          "rectPoint1",
          "rectPoint2",
          "rectPoint3",
          "rectPoint4",
        ],
      },
      {
        model: udBox,
        zone: "udBoxMove",
        group: ["udBoxMove", "udPoint1", "udPoint2", "udPoint3", "udPoint4"],
      },
      {
        model: rectBox,
        zone: "rectBoxMove",
        group: [
          "rectBoxMove",
          "rectPoint1",
          "rectPoint2",
          "rectPoint3",
          "rectPoint4",
        ],
      },
      {
        model: new Line(
          this.base.topLine.point1,
          this.base.topLine.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "move",
        group: ["move", "topLineRotate"],
      },
    ]

    const moveModels: BaseModelResult[] = [
      {
        model: getPoint(udPoints[0], fixedSize(notShownPointSize)),
        zone: "udPoint1",
        isHiden,
      },
      {
        model: getPoint(udPoints[1], fixedSize(notShownPointSize)),
        zone: "udPoint2",
        isHiden,
      },
      {
        model: getPoint(udPoints[2], fixedSize(notShownPointSize)),
        zone: "udPoint3",
        isHiden,
      },
      {
        model: getPoint(udPoints[3], fixedSize(notShownPointSize)),
        zone: "udPoint4",
        isHiden,
      },
      {
        model: new Line(
          this.base.udDividingLine.point1,
          this.base.udDividingLine.point2,
          fixedSize(notShownLineWidth),
        ),
        zone: "udDividingLineMove",
        group: [
          "udDividingLineMove",
          "udBoxMove",
          "udPoint1",
          "udPoint2",
          "udPoint3",
          "udPoint4",
        ],
      },
      {
        model: getPoint(rectPoints[0], fixedSize(notShownPointSize)),
        zone: "rectPoint1",
        isHiden,
      },
      {
        model: getPoint(rectPoints[1], fixedSize(notShownPointSize)),
        zone: "rectPoint2",
        isHiden,
      },
      {
        model: getPoint(rectPoints[2], fixedSize(notShownPointSize)),
        zone: "rectPoint3",
        isHiden,
      },
      {
        model: getPoint(rectPoints[3], fixedSize(notShownPointSize)),
        zone: "rectPoint4",
        isHiden,
      },
      {
        model: new Line(
          this.base.rect33DividingLine.point1,
          this.base.rect33DividingLine.point2,
          fixedSize(notShownLineWidth),
        ),
        zone: "rectDividingLineMove",
        group: [
          "rectDividingLineMove",
          "rectBoxMove",
          "rectPoint1",
          "rectPoint2",
          "rectPoint3",
          "rectPoint4",
        ],
      },
      {
        model: udBox,
        zone: "udBoxMove",
        group: ["udBoxMove", "udPoint1", "udPoint2", "udPoint3", "udPoint4"],
      },
      {
        model: rectBox,
        zone: "rectBoxMove",
        group: [
          "rectBoxMove",
          "rectPoint1",
          "rectPoint2",
          "rectPoint3",
          "rectPoint4",
        ],
      },
      {
        model: new Line(
          this.base.topLine.point1,
          this.base.topLine.point2,
          fixedSize(notShownLineWidth),
        ),
        zone: "move",
        group: ["move", "topLineRotate"],
      },
    ]
    // sortForearmVec2([])
    const highlightModel: BaseModelResult[] = [
      // 用于显示高亮区域的model
      {
        model: boxToDiagonal(
          fourPointsToBox({
            p1: udPoints[0],
            p2: this.base.udDividingLine.point1,
            p3: this.base.udDividingLine.point2,
            p4: udPoints[1],
          }),
        ),
        zone: "highlightUdBox1",
        group: ["udRotate1"],
      },
      {
        model: boxToDiagonal(
          fourPointsToBox({
            p1: this.base.udDividingLine.point1,
            p2: udPoints[3],
            p3: udPoints[2],
            p4: this.base.udDividingLine.point2,
          }),
        ),
        zone: "highlightUdBox2",
        group: ["udRotate2"],
      },
      {
        model: new Line(
          this.base.udDividingLine.point1,
          this.base.udDividingLine.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "highlightUdDividingLine",
        group: ["udRotate1", "udRotate2"],
      },

      {
        model: boxToDiagonal(
          fourPointsToBox({
            p1: rectPoints[0],
            p2: this.base.rect33DividingLine.point1,
            p3: this.base.rect33DividingLine.point2,
            p4: rectPoints[1],
          }),
        ),
        zone: "highlightUdBox1",
        group: ["rectRotate1"],
      },
      {
        model: boxToDiagonal(
          fourPointsToBox({
            p1: this.base.rect33DividingLine.point1,
            p2: rectPoints[3],
            p3: rectPoints[2],
            p4: this.base.rect33DividingLine.point2,
          }),
        ),
        zone: "highlightUdBox2",
        group: ["rectRotate2"],
      },
      {
        model: new Line(
          this.base.rect33DividingLine.point1,
          this.base.rect33DividingLine.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "highlightRectDividingLine",
        group: ["rectRotate1", "rectRotate2"],
      },
    ]
    const shownModels: BaseModelResult[] = [
      {
        model: new Line(
          udPoints[2],
          rectPoints[3],
          fixedSize(generalLineWidth),
        ),
        zone: "none",
      },
      {
        model: new Line(
          udPoints[1],
          rectPoints[0],
          fixedSize(generalLineWidth),
        ),
        zone: "none",
      },
      {
        model: new Line(
          this.base.udDividingLine.point2,
          this.base.rect33DividingLine.point1,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
      },
    ]
    const ms = match(mode)
      .with("general", () => [...rotateShowModels, ...moveShownModels])
      .with("move", () => [
        // ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        // ...rotateShowModels.map((m) => ({ ...m, zone: "none" })),
        // extraMoveLine,
        ...moveModels,
        ...moveShownModels.map((m) => ({ ...m, isHiden: false })),
      ])
      .with("rotate", () => [
        ...rotateModels,
        ...rotateShowModels.map((m) => ({ ...m, isHiden: false })),
        ...moveShownModels.map((m) => ({ ...m, zone: "none" })),
        ...highlightModel,
      ])
      .with("shown", () => [
        ...shownModels,
        ...rotateShowModels.map((m) => ({ ...m, zone: "none" })),
        ...moveShownModels.map((m) => ({ ...m, zone: "none" })),
      ])
      .otherwise(() => [...rotateShowModels, ...moveShownModels])
    return ms
  }

  setOptions(o: Partial<RoiForearm>) {
    const update = updateClass<RoiForearm>(
      (x) =>
        new RoiForearm(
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
    return new RoiForearm(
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

  rotateByPoint(drag: Drag, rotationPoint: vec2) {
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
    const affine = rotate(current, last, rotationPoint)

    const modelMatrix = mat3.multiply(mat3.create(), this.modelMatrix, affine)
    return this.setOptions({ modelMatrix })
  }

  getXRange = (p1: vec2, p2: vec2) => {
    return p1[0] < p2[0]
      ? {
          start: vec2.fromValues(p1[0] + 5, p1[1]),
          end: vec2.fromValues(p2[0] - 5, p2[1]),
        }
      : {
          start: vec2.fromValues(p2[0] + 5, p2[1]),
          end: vec2.fromValues(p1[0] - 5, p1[1]),
        }
  }

  editOnMove(hotZone: RoiForearmZone, drag: Drag): Entity2d {
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)

    // const udBox0 = boxToDiagonal(this.base.ud)
    const udPoints0 = boxPoints(this.base.ud)

    const udPoints = sortForearmVec2([
      this.base.topLine.point1,
      this.base.topLine.point2,
    ])(udPoints0)
    const ub = fourPointsToBoxByOrder(pointsToRect(udPoints))(
      sortForearm2([this.base.topLine.point1, this.base.topLine.point2]),
    )
    const udBox = boxToDiagonal(ub)

    const udCurrent = vec2ApplyInverMat3(udBox.modelMatrix)(current)
    const udLast = vec2ApplyInverMat3(udBox.modelMatrix)(last)

    const udDelta = vec2.sub(vec2.create(), udCurrent, udLast)

    const rectPoints0 = boxPoints(this.base.rect33)
    const rectPoints = sortForearmVec2([
      this.base.topLine.point1,
      this.base.topLine.point2,
    ])(rectPoints0)
    const rectBox = boxToDiagonal(
      fourPointsToBoxByOrder(pointsToRect(rectPoints))(
        sortForearm2([this.base.topLine.point1, this.base.topLine.point2]),
      ),
    )
    const rectCurrent = vec2ApplyInverMat3(rectBox.modelMatrix)(current)
    const rectLast = vec2ApplyInverMat3(rectBox.modelMatrix)(last)
    const rectDelta = vec2.sub(vec2.create(), rectCurrent, rectLast)

    return match(hotZone)
      .with("udBoxMove", () => {
        const newModelMatrix = mat3.mul(
          mat3.create(),
          mat3.fromTranslation(mat3.create(), delta),
          udBox.modelMatrix,
        )
        return this.setOptions({
          base: {
            ...this.base,
            ud: modifyBoxModelMatrix((m) => newModelMatrix)(udBox),
            udDividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point1,
                delta,
              ),
              point2: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point2,
                delta,
              ),
            },
          },
        })
      })
      .with("rectBoxMove", () => {
        const newModelMatrix = mat3.mul(
          mat3.create(),
          mat3.fromTranslation(mat3.create(), delta),
          rectBox.modelMatrix,
        )
        return this.setOptions({
          base: {
            ...this.base,
            rect33: modifyBoxModelMatrix((m) => newModelMatrix)(rectBox),
            rect33DividingLine: {
              point1: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point1,
                delta,
              ),
              point2: vec2.add(
                vec2.create(),
                this.base.rect33DividingLine.point2,
                delta,
              ),
            },
          },
        })
      })

      .with("udPoint1", () => {
        let point1 = vec2.add(vec2.create(), udBox.leftTop, udDelta)

        let tranDividingPoint1 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(udBox.modelMatrix)(
            this.base.udDividingLine.point1,
          ),
          vec2.fromValues(0, udDelta[1]),
        )
        const tranDividingPoint2 = vec2ApplyInverMat3(udBox.modelMatrix)(
          this.base.udDividingLine.point2,
        )
        if (point1[0] >= tranDividingPoint2[0] - 5) {
          point1 = vec2.fromValues(tranDividingPoint2[0] - 5, point1[1])
        }
        if (point1[1] > tranDividingPoint2[1] - 5) {
          point1 = vec2.fromValues(point1[0], tranDividingPoint2[1] - 5)
          tranDividingPoint1 = vec2.fromValues(
            tranDividingPoint2[0],
            tranDividingPoint2[1] - 5,
          )
        }

        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(point1, udBox.rightBottom, udBox.modelMatrix),

            udDividingLine: {
              point1: vec2ApplyMat3(udBox.modelMatrix)(tranDividingPoint1),

              point2: this.base.udDividingLine.point2,
            },
          },
        })
      })

      .with("udPoint4", () => {
        let point2 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(udBox.modelMatrix)(udPoints[3]),
          udDelta,
        )
        let tranDividingPoint1 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(udBox.modelMatrix)(
            this.base.udDividingLine.point1,
          ),
          vec2.fromValues(0, udDelta[1]),
        )
        const tranDividingPoint2 = vec2ApplyInverMat3(udBox.modelMatrix)(
          this.base.udDividingLine.point2,
        )

        if (point2[0] < tranDividingPoint1[0] + 5) {
          point2 = vec2.fromValues(tranDividingPoint1[0] + 5, point2[1])
        }

        if (point2[1] > tranDividingPoint2[1] - 5) {
          point2 = vec2.fromValues(point2[0], tranDividingPoint2[1] - 5)
          tranDividingPoint1 = vec2.fromValues(
            tranDividingPoint2[0],
            tranDividingPoint2[1] - 5,
          )
        }

        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              vec2.fromValues(udBox.leftTop[0], point2[1]),
              vec2.fromValues(point2[0], udBox.rightBottom[1]),
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: vec2ApplyMat3(udBox.modelMatrix)(tranDividingPoint1),
              point2: this.base.udDividingLine.point2,
            },
          },
        })
      })
      .with("udPoint3", () => {
        let point3 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(udBox.modelMatrix)(udPoints[2]),
          udDelta,
        )
        let tranDividingPoint1 = vec2ApplyInverMat3(udBox.modelMatrix)(
          this.base.udDividingLine.point1,
        )
        let tranDividingPoint2 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(udBox.modelMatrix)(
            this.base.udDividingLine.point2,
          ),
          vec2.fromValues(0, udDelta[1]),
        )

        if (point3[0] < tranDividingPoint1[0] + 5) {
          point3 = vec2.fromValues(tranDividingPoint1[0] + 5, point3[1])
        }

        if (point3[1] < tranDividingPoint1[1] + 5) {
          point3 = vec2.fromValues(point3[0], tranDividingPoint1[1] + 5)
          tranDividingPoint2 = vec2.fromValues(
            tranDividingPoint2[0],
            tranDividingPoint1[1] + 5,
          )
        }
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(udBox.leftTop, point3, udBox.modelMatrix),
            udDividingLine: {
              point1: this.base.udDividingLine.point1,
              point2: vec2ApplyMat3(udBox.modelMatrix)(tranDividingPoint2),
            },
          },
        })
      })
      .with("udPoint2", () => {
        let point4 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(udBox.modelMatrix)(udPoints[1]),
          udDelta,
        )
        let tranDividingPoint1 = vec2ApplyInverMat3(udBox.modelMatrix)(
          this.base.udDividingLine.point1,
        )
        let tranDividingPoint2 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(udBox.modelMatrix)(
            this.base.udDividingLine.point2,
          ),
          vec2.fromValues(0, udDelta[1]),
        )

        if (point4[0] > tranDividingPoint1[0] - 5) {
          point4 = vec2.fromValues(tranDividingPoint1[0] - 5, point4[1])
        }

        if (point4[1] < tranDividingPoint1[1] + 5) {
          point4 = vec2.fromValues(point4[0], tranDividingPoint1[1] + 5)
          tranDividingPoint2 = vec2.fromValues(
            tranDividingPoint2[0],
            tranDividingPoint1[1] + 5,
          )
        }
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              vec2.fromValues(point4[0], udBox.leftTop[1]),
              vec2.fromValues(udBox.rightBottom[0], point4[1]),
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: this.base.udDividingLine.point1,
              point2: vec2ApplyMat3(udBox.modelMatrix)(tranDividingPoint2),
            },
          },
        })
      })
      .with("rectPoint1", () => {
        let point1 = vec2.add(vec2.create(), rectBox.leftTop, rectDelta)
        let tranDividingPoint1 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(rectBox.modelMatrix)(
            this.base.rect33DividingLine.point1,
          ),
          vec2.fromValues(0, rectDelta[1]),
        )
        const tranDividingPoint2 = vec2ApplyInverMat3(rectBox.modelMatrix)(
          this.base.rect33DividingLine.point2,
        )

        if (point1[0] > tranDividingPoint1[0] - 5) {
          point1 = vec2.fromValues(tranDividingPoint1[0] - 5, point1[1])
        }

        if (point1[1] > tranDividingPoint2[1] - 5) {
          point1 = vec2.fromValues(point1[0], tranDividingPoint2[1] - 5)
          tranDividingPoint1 = vec2.fromValues(
            tranDividingPoint2[0],
            tranDividingPoint2[1] - 5,
          )
        }
        return this.setOptions({
          base: {
            ...this.base,
            rect33: new BoxDiagonal(
              point1,
              rectBox.rightBottom,
              rectBox.modelMatrix,
            ),
            rect33DividingLine: {
              point1: vec2ApplyMat3(rectBox.modelMatrix)(tranDividingPoint1),
              point2: this.base.rect33DividingLine.point2,
            },
          },
        })
      })
      .with("rectPoint4", () => {
        let point2 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(rectBox.modelMatrix)(rectPoints[3]),
          rectDelta,
        )
        let tranDividingPoint1 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(rectBox.modelMatrix)(
            this.base.rect33DividingLine.point1,
          ),
          vec2.fromValues(0, rectDelta[1]),
        )
        const tranDividingPoint2 = vec2ApplyInverMat3(rectBox.modelMatrix)(
          this.base.rect33DividingLine.point2,
        )

        if (point2[0] < tranDividingPoint1[0] + 5) {
          point2 = vec2.fromValues(tranDividingPoint1[0] + 5, point2[1])
        }

        if (point2[1] > tranDividingPoint2[1] - 5) {
          point2 = vec2.fromValues(point2[0], tranDividingPoint2[1] - 5)
          tranDividingPoint1 = vec2.fromValues(
            tranDividingPoint2[0],
            tranDividingPoint2[1] - 5,
          )
        }
        return this.setOptions({
          base: {
            ...this.base,
            rect33: new BoxDiagonal(
              vec2.fromValues(rectBox.leftTop[0], point2[1]),
              vec2.fromValues(point2[0], rectBox.rightBottom[1]),
              rectBox.modelMatrix,
            ),
            rect33DividingLine: {
              point1: vec2ApplyMat3(rectBox.modelMatrix)(tranDividingPoint1),
              point2: this.base.rect33DividingLine.point2,
            },
          },
        })
      })
      .with("rectPoint3", () => {
        let point3 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(rectBox.modelMatrix)(rectPoints[2]),
          rectDelta,
        )
        let tranDividingPoint1 = vec2ApplyInverMat3(rectBox.modelMatrix)(
          this.base.rect33DividingLine.point1,
        )
        let tranDividingPoint2 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(rectBox.modelMatrix)(
            this.base.rect33DividingLine.point2,
          ),
          vec2.fromValues(0, rectDelta[1]),
        )

        if (point3[0] < tranDividingPoint1[0] + 5) {
          point3 = vec2.fromValues(tranDividingPoint1[0] + 5, point3[1])
        }

        if (point3[1] < tranDividingPoint1[1] + 5) {
          point3 = vec2.fromValues(point3[0], tranDividingPoint1[1] + 5)
          tranDividingPoint2 = vec2.fromValues(
            tranDividingPoint2[0],
            tranDividingPoint1[1] + 5,
          )
        }
        return this.setOptions({
          base: {
            ...this.base,
            rect33: new BoxDiagonal(
              rectBox.leftTop,
              point3,
              rectBox.modelMatrix,
            ),
            rect33DividingLine: {
              point1: this.base.rect33DividingLine.point1,
              point2: vec2ApplyMat3(rectBox.modelMatrix)(tranDividingPoint2),
            },
          },
        })
      })
      .with("rectPoint2", () => {
        let point4 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(rectBox.modelMatrix)(rectPoints[1]),
          rectDelta,
        )
        let tranDividingPoint1 = vec2ApplyInverMat3(rectBox.modelMatrix)(
          this.base.rect33DividingLine.point1,
        )
        let tranDividingPoint2 = vec2.add(
          vec2.create(),
          vec2ApplyInverMat3(rectBox.modelMatrix)(
            this.base.rect33DividingLine.point2,
          ),
          vec2.fromValues(0, rectDelta[1]),
        )

        if (point4[0] > tranDividingPoint1[0] - 5) {
          point4 = vec2.fromValues(tranDividingPoint1[0] - 5, point4[1])
        }

        if (point4[1] < tranDividingPoint1[1] + 5) {
          point4 = vec2.fromValues(point4[0], tranDividingPoint1[1] + 5)
          tranDividingPoint2 = vec2.fromValues(
            tranDividingPoint2[0],
            tranDividingPoint1[1] + 5,
          )
        }
        return this.setOptions({
          base: {
            ...this.base,
            rect33: new BoxDiagonal(
              vec2.fromValues(point4[0], rectBox.leftTop[1]),
              vec2.fromValues(rectBox.rightBottom[0], point4[1]),
              rectBox.modelMatrix,
            ),
            rect33DividingLine: {
              point1: this.base.rect33DividingLine.point1,
              point2: vec2ApplyMat3(rectBox.modelMatrix)(tranDividingPoint2),
            },
          },
        })
      })
      .with("udDividingLineP2", () => {
        return this.setOptions({
          base: {
            ...this.base,
            ud: new BoxDiagonal(
              vec2.fromValues(udBox.leftTop[0] + 0, udBox.leftTop[1]),
              vec2.fromValues(
                udBox.rightBottom[0],
                udBox.rightBottom[1] + udDelta[1],
              ),
              udBox.modelMatrix,
            ),
            udDividingLine: {
              point1: this.base.udDividingLine.point1,
              point2: vec2.add(
                vec2.create(),
                this.base.udDividingLine.point2,
                vec2.fromValues(0, delta[1]),
              ),
            },
          },
        })
      })
      .with("udDividingLineMove", () => {
        // 移动后的point1位置
        let point1 = vec2ApplyInverMat3(udBox.modelMatrix)(
          this.base.udDividingLine.point1,
        )
        let point2 = vec2ApplyInverMat3(udBox.modelMatrix)(
          this.base.udDividingLine.point2,
        )

        let movedPoint1 = vec2.add(
          vec2.create(),
          point1,
          vec2.fromValues(udDelta[0], 0),
        )

        if (movedPoint1[0] < udBox.leftTop[0] + 5) {
          movedPoint1 = vec2.fromValues(udBox.leftTop[0] + 5, movedPoint1[1])
        }
        if (movedPoint1[0] > udBox.rightBottom[0] - 5) {
          movedPoint1 = vec2.fromValues(
            udBox.rightBottom[0] - 5,
            movedPoint1[1],
          )
        }

        let movedPoint2 = vec2.add(
          vec2.create(),
          point2,
          vec2.fromValues(udDelta[0], 0),
        )
        if (movedPoint2[0] < udBox.leftTop[0] + 5) {
          movedPoint2 = vec2.fromValues(udBox.leftTop[0] + 5, movedPoint2[1])
        }
        if (movedPoint2[0] > udBox.rightBottom[0] - 5) {
          movedPoint2 = vec2.fromValues(
            udBox.rightBottom[0] - 5,
            movedPoint2[1],
          )
        }

        return this.setOptions({
          base: {
            ...this.base,
            udDividingLine: {
              point1: vec2ApplyMat3(udBox.modelMatrix)(movedPoint1),
              point2: vec2ApplyMat3(udBox.modelMatrix)(movedPoint2),
            },
          },
        })
      })
      .with("rectDividingLineMove", () => {
        // 移动后的point1位置
        const point1 = vec2ApplyInverMat3(rectBox.modelMatrix)(
          this.base.rect33DividingLine.point1,
        )
        const point2 = vec2ApplyInverMat3(rectBox.modelMatrix)(
          this.base.rect33DividingLine.point2,
        )

        let movedPoint1 = vec2.add(
          vec2.create(),
          point1,
          vec2.fromValues(rectDelta[0], 0),
        )
        if (movedPoint1[0] < rectBox.leftTop[0] + 5) {
          movedPoint1 = vec2.fromValues(rectBox.leftTop[0] + 5, movedPoint1[1])
        }
        if (movedPoint1[0] > rectBox.rightBottom[0] - 5) {
          movedPoint1 = vec2.fromValues(
            rectBox.rightBottom[0] - 5,
            movedPoint1[1],
          )
        }

        let movedPoint2 = vec2.add(
          vec2.create(),
          point2,
          vec2.fromValues(rectDelta[0], 0),
        )
        if (movedPoint2[0] < rectBox.leftTop[0] + 5) {
          movedPoint2 = vec2.fromValues(rectBox.leftTop[0] + 5, movedPoint2[1])
        }
        if (movedPoint2[0] > rectBox.rightBottom[0] - 5) {
          movedPoint2 = vec2.fromValues(
            rectBox.rightBottom[0] - 5,
            movedPoint2[1],
          )
        }
        return this.setOptions({
          base: {
            ...this.base,
            rect33DividingLine: {
              point1: vec2ApplyMat3(rectBox.modelMatrix)(movedPoint1),
              point2: vec2ApplyMat3(rectBox.modelMatrix)(movedPoint2),
            },
          },
        })
      })
      .with("topLineRotate", () => {
        return this.rotateByPoint(
          drag,
          vec2.multiply(
            vec2.create(),
            vec2.fromValues(0.5, 0.5),
            vec2.add(
              vec2.create(),
              this.base.topLine.point1,
              this.base.topLine.point2,
            ),
          ),
        )
      })
      .with("udRotate1", () => {
        const rotationPoint = calcRotationCenter(
          udPoints[0],
          this.base.udDividingLine.point1,
          this.base.udDividingLine.point2,
          udPoints[1],
        )
        return this.rotateByPoint(drag, rotationPoint)
      })
      .with("udRotate2", () => {
        const rotationPoint = calcRotationCenter(
          this.base.udDividingLine.point1,
          udPoints[3],
          udPoints[2],
          this.base.udDividingLine.point2,
        )
        return this.rotateByPoint(drag, rotationPoint)
      })
      .with("rectRotate1", () => {
        const rotationPoint = calcRotationCenter(
          rectPoints[0],
          this.base.rect33DividingLine.point1,
          this.base.rect33DividingLine.point2,
          rectPoints[1],
        )
        return this.rotateByPoint(drag, rotationPoint)
      })
      .with("rectRotate2", () => {
        const rotationPoint = calcRotationCenter(
          this.base.rect33DividingLine.point1,
          rectPoints[3],
          rectPoints[2],
          this.base.rect33DividingLine.point2,
        )
        return this.rotateByPoint(drag, rotationPoint)
      })
      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))

      .otherwise(() => this as RoiForearm)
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

export const sortForearmVec2 =
  (topLine: [vec2, vec2]) =>
  (rect: [vec2, vec2, vec2, vec2]): [vec2, vec2, vec2, vec2] => {
    const ps = rect
    const l: [vec2, vec2] = topLine
    const directionL = vec2.sub(vec2.create(), l[1], l[0])

    const o = orientation(ps[0], ps[1], ps[2])

    const c: [vec2, vec2, vec2, vec2] =
      o === 1 ? ps : [ps[3], ps[2], ps[1], ps[0]]

    const pointsToLine = (points: vec2[]): [vec2, vec2][] => {
      return points.length === 1
        ? [[points[0]!, points[1]!]]
        : points.map((v, i) =>
            i < points.length - 1
              ? [v, points[i + 1]!]
              : [points[points.length - 1]!, points[0]!],
          )
    }

    let index = 0
    pointsToLine(c).map((p, i) => {
      const direction = vec2.sub(vec2.create(), p[1], p[0])
      const angle = vec2.angle(direction, directionL)
      const re = Math.abs(angle - Math.PI) < 0.001
      index = re ? i : index
    })

    const result = match(index)
      .with(0, () => [c[1], c[2], c[3], c[0]])
      .with(1, () => [c[2], c[3], c[0], c[1]])
      .with(2, () => [c[3], c[0], c[1], c[2]])
      .with(3, () => [c[0], c[1], c[2], c[3]])
      .otherwise(() => [c[0], c[1], c[2], c[3]])
    // console.log("1165: ", ps, l, o, result)
    return result as [vec2, vec2, vec2, vec2]
  }

export const sortForearm2 =
  (topLine: [vec2, vec2]) =>
  (rect: {
    p1: vec2
    p2: vec2
    p3: vec2
    p4: vec2
  }): { p1: vec2; p2: vec2; p3: vec2; p4: vec2 } => {
    const ps = [rect.p1, rect.p2, rect.p3, rect.p4] as [vec2, vec2, vec2, vec2]
    const l: [vec2, vec2] = topLine

    const result = sortForearmVec2(l)(ps)

    return { p1: result[0], p2: result[1], p3: result[2], p4: result[3] }
  }
const pointsToRect = (ps: [vec2, vec2, vec2, vec2]) => {
  return { p1: ps[0], p2: ps[1], p3: ps[2], p4: ps[3] }
}
