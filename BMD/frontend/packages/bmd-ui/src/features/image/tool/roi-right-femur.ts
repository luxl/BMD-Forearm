import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { Point, generalPointSize } from "../geometry2d/point"
import { Line, generalLineWidth } from "../geometry2d/line"
import {
  BaseModel,
  GeneralZones,
  getPoint,
  getPointRotation,
} from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import {
  BaseModelResult,
  DrawingState,
  Entity2d,
  EntityOperationMode,
  MeasurelineBase,
  RoiLeftFemurBase,
  RoiRightFemurBase,
  defaultColor,
  projection,
  rotate,
} from "./entity2d"
import {
  BoxDiagonal,
  boxPoints,
  boxToCenterSize,
  boxToDiagonal,
  modifyBoxModelMatrix,
} from "../geometry2d/box"
import { optic } from "optics-ts"
import { fourPointsToBox, vec2ApplyInverMat3, vec2ApplyMat3 } from "./roi"

type RoiRightFemurOtherZone =
  | "headMove"
  | "neckMove"
  | "femoralMove"
  | "neckRotate"
  | "femoralRotate"
  | "femoralPoint1"
  | "femoralPoint2"
  | "neckPoint1"
  | "neckPoint2"
  | "neckPoint3"
  | "neckPoint4"
  | "neckLine12"
  | "neckLine23"
  | "neckLine34"
  | "neckLine41"
  | "shaftMove"
  | "shaftPoint1"
  | "shaftPoint2"
  | "shaftRotate"

export type RoiRighttFemurZone = RoiRightFemurOtherZone | GeneralZones
export class RoiRightFemur extends Entity2d {
  constructor(
    public readonly base: RoiRightFemurBase,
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
    const p1 = this.base.editableFemoralShaftCentralLine.point1
    const p2 = this.base.editableFemoralShaftCentralLine.point2
    return vec2.multiply(
      vec2.create(),
      vec2.fromValues(0.5, 0.5),
      vec2.add(vec2.create(), p1, p2),
    )
  }

  baseModels(
    mode: EntityOperationMode,
    fixedSize: (s: number) => number = (s) => s,
  ): BaseModelResult[] {
    const circle = this.base.editableNeckHead.editableFemoralHeadCircle
    const box = boxToDiagonal(
      this.base.editableNeckHead.editableFemoralNeck.box,
    )
    console.log(fixedSize(generalLineWidth), fixedSize(generalPointSize))

    const toNeckHead = (p: vec2) =>
      vec2.transformMat3(
        vec2.create(),
        p,
        this.base.editableNeckHead.modelMatrix,
      )

    const newBox = modifyBoxModelMatrix((m) =>
      mat3.mul(mat3.create(), this.base.editableNeckHead.modelMatrix, m),
    )(box)
    const bPoints = boxPoints(newBox)

    const femoral = this.base.editableNeckHead.editableFemoralNeckCentralLine
    const shaft = this.base.editableFemoralShaftCentralLine
    const shown = false
    const hiden = true

    const rotateModels: BaseModelResult[] = [
      {
        model: getPointRotation(
          toNeckHead(femoral.point1),
          toNeckHead(femoral.point2),
          fixedSize(generalPointSize),
        ),
        zone: "femoralRotate",
        isHiden: hiden,
      },

      {
        model: getPointRotation(
          toNeckHead(femoral.point2),
          toNeckHead(femoral.point1),
          fixedSize(generalPointSize),
        ),
        zone: "femoralRotate",
        isHiden: hiden,
      },
      {
        model: getPointRotation(
          bPoints[0],
          bPoints[2],
          fixedSize(generalPointSize),
        ),
        zone: "neckRotate",
        isHiden: hiden,
      },
      {
        model: getPointRotation(
          bPoints[1],
          bPoints[3],
          fixedSize(generalPointSize),
        ),
        zone: "neckRotate",
        isHiden: hiden,
      },
      {
        model: getPointRotation(
          bPoints[2],
          bPoints[0],
          fixedSize(generalPointSize),
        ),
        zone: "neckRotate",
        isHiden: hiden,
      },
      {
        model: getPointRotation(
          bPoints[3],
          bPoints[1],
          fixedSize(generalPointSize),
        ),
        zone: "neckRotate",
        isHiden: hiden,
      },
      {
        model: getPointRotation(
          shaft.point1,
          shaft.point2,
          fixedSize(generalPointSize),
        ),
        zone: "shaftRotate",
        isHiden: hiden,
      },
      {
        model: getPointRotation(
          shaft.point2,
          shaft.point1,
          fixedSize(generalPointSize),
        ),
        zone: "shaftRotate",
        isHiden: hiden,
      },
    ]

    const moveModels: BaseModelResult[] = [
      {
        model: new Point(
          toNeckHead(circle.position),
          true,
          { start: 0, end: circle.radius },
          { start: 0, end: circle.radius },
        ),
        zone: "headMove",
        isHiden: shown,
        group: ["headMove"],
      },
      {
        model: newBox,
        zone: "neckMove",
        isHiden: shown,
        group: [
          "neckMove",
          "neckPoint1",
          "neckPoint2",
          "neckPoint3",
          "neckPoint4",
          "neckRotate",
        ],
      },

      {
        model: getPoint(
          toNeckHead(femoral.point1),
          fixedSize(generalPointSize),
        ),
        zone: "femoralPoint1",
        isHiden: hiden,
      },
      {
        model: getPoint(
          toNeckHead(femoral.point2),
          fixedSize(generalPointSize),
        ),
        zone: "femoralPoint2",
        isHiden: hiden,
      },

      {
        model: new Line(
          toNeckHead(femoral.point1),
          toNeckHead(femoral.point2),
          fixedSize(generalLineWidth),
        ),
        zone: "femoralMove",
        isHiden: shown,
        group: [
          "femoralMove",
          "femoralPoint1",
          "femoralPoint2",
          "femoralRotate",
        ],
      },

      {
        model: getPoint(bPoints[0], fixedSize(generalPointSize)),
        zone: "neckPoint1",
        isHiden: hiden,
      },
      {
        model: getPoint(bPoints[1], fixedSize(generalPointSize)),
        zone: "neckPoint2",
        isHiden: hiden,
      },
      {
        model: getPoint(bPoints[2], fixedSize(generalPointSize)),
        zone: "neckPoint3",
        isHiden: hiden,
      },
      {
        model: getPoint(bPoints[3], fixedSize(generalPointSize)),
        zone: "neckPoint4",
        isHiden: hiden,
      },

      // {
      //   model: new Line(bPoints[0], bPoints[1], fixedSize(generalLineWidth)),
      //   zone: "neckLine12",
      //   isHiden: hiden,
      // },
      // {
      //   model: new Line(bPoints[1], bPoints[2], fixedSize(generalLineWidth)),
      //   zone: "neckLine23",
      //   isHiden: hiden,
      // },
      // {
      //   model: new Line(bPoints[2], bPoints[3], fixedSize(generalLineWidth)),
      //   zone: "neckLine34",
      //   isHiden: hiden,
      // },
      // {
      //   model: new Line(bPoints[3], bPoints[0], fixedSize(generalLineWidth)),
      //   zone: "neckLine41",
      //   isHiden: hiden,
      // },

      {
        model: getPoint(shaft.point1, fixedSize(generalPointSize)),
        zone: "shaftPoint1",
        isHiden: hiden,
      },
      {
        model: getPoint(shaft.point2, fixedSize(generalPointSize)),
        zone: "shaftPoint2",
        isHiden: hiden,
      },

      {
        model: new Line(
          shaft.point1,
          shaft.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "shaftMove",
        isHiden: shown,
        group: ["shaftMove", "shaftRotate", "shaftPoint1", "shaftPoint2"],
      },
    ]

    const midSquare = {
      p1: this.base.middleSquare.point1,
      p2: this.base.middleSquare.point2,
      p3: this.base.middleSquare.point3,
      p4: this.base.middleSquare.point4,
    }
    const shownModels: BaseModelResult[] = [
      // { model: fourPointsToBox(midSquare), zone: "none", isHiden: shown },
      // mid square
      {
        model: new Line(
          this.base.middleSquare.point1,
          this.base.middleSquare.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.middleSquare.point2,
          this.base.middleSquare.point3,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.middleSquare.point3,
          this.base.middleSquare.point4,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.middleSquare.point4,
          this.base.middleSquare.point1,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },

      {
        model: new Line(
          this.base.shownFemoralNeckCentralLine.point1,
          this.base.shownFemoralNeckCentralLine.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      // {
      //   model: new Line(
      //     this.base.shownFemoralNeckNarrowLine.point1,
      //     this.base.shownFemoralNeckNarrowLine.point2,
      //   ),
      //   zone: "none",
      //   isHiden: shown,
      // },
      // {
      //   model: new Line(
      //     this.base.shownFemoralNeckNarrowWholeLine.point1,
      //     this.base.shownFemoralNeckNarrowWholeLine.point2,
      //   ),
      //   zone: "none",
      //   isHiden: shown,
      // },
      {
        model: newBox,
        zone: "none",
        isHiden: shown,
      },
      // {
      //   model: new Line(),
      //   zone: "none",
      //   isHiden: shown,
      // },

      // down triangle
      {
        model: new Line(
          this.base.downTriangle.point1,
          this.base.downTriangle.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.downTriangle.point2,
          this.base.downTriangle.point3,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.downTriangle.point3,
          this.base.downTriangle.point1,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },

      // up triangle
      {
        model: new Line(
          this.base.upTriangle.point1,
          this.base.upTriangle.point2,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.upTriangle.point2,
          this.base.upTriangle.point3,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.upTriangle.point3,
          this.base.upTriangle.point4,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.upTriangle.point4,
          this.base.upTriangle.point1,
          fixedSize(generalLineWidth),
        ),
        zone: "none",
        isHiden: shown,
      },
    ]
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
      .with("shown", () => [...shownModels])
      .otherwise(() => [...rotateModels, ...moveModels])
  }

  setOptions(o: Partial<RoiRightFemur>) {
    const update = updateClass<RoiRightFemur>(
      (x) =>
        new RoiRightFemur(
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
    return new RoiRightFemur(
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

  editOnMove(hotZone: RoiRighttFemurZone, drag: Drag): Entity2d {
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)

    const neckHeadCurrent = vec2ApplyInverMat3(
      this.base.editableNeckHead.modelMatrix,
    )(current)
    const neckHeadLast = vec2ApplyInverMat3(
      this.base.editableNeckHead.modelMatrix,
    )(last)
    const neckHeadDelta = vec2.sub(vec2.create(), neckHeadCurrent, neckHeadLast)

    const neckBox = this.base.editableNeckHead.editableFemoralNeck.box
    const femoral = this.base.editableNeckHead.editableFemoralNeckCentralLine
    const femoralLline = vec2.sub(vec2.create(), femoral.point2, femoral.point1)
    const shaft = this.base.editableFemoralShaftCentralLine
    const neckBoxDiagnal = boxToDiagonal(neckBox)

    const neckCurrent = vec2ApplyInverMat3(neckBox.modelMatrix)(neckHeadCurrent)
    const neckLast = vec2ApplyInverMat3(neckBox.modelMatrix)(neckHeadLast)
    const neckDelta = vec2.sub(vec2.create(), neckCurrent, neckLast)

    return match(hotZone)
      .with("femoralMove", () => {
        const modelMatrix = mat3.translate(
          mat3.create(),
          this.base.editableNeckHead.modelMatrix,
          neckHeadDelta,
        )
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: { ...this.base.editableNeckHead, modelMatrix },
          },
        })
      })
      .with("neckMove", () => {
        const boxModelMatrix = mat3.translate(
          mat3.create(),
          neckBox.modelMatrix,
          neckDelta,
        )
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                ...this.base.editableNeckHead.editableFemoralNeck,
                box: modifyBoxModelMatrix((m) => boxModelMatrix)(neckBox),
              },
            },
          },
        })
      })
      .with("headMove", () => {
        // const normal = vec2.normalize(vec2.create(), femoralLline)
        // const angle = vec2.angle(neckHeadDelta, femoralLline)
        // const length = vec2.length(neckHeadDelta) * Math.cos(angle)
        // const d = vec2.scale(vec2.create(), normal, length)
        const d = projection(femoralLline, neckHeadDelta)
        const position = vec2.add(
          vec2.create(),
          this.base.editableNeckHead.editableFemoralHeadCircle.position,
          d,
        )
        const r = this.base.editableNeckHead.editableFemoralHeadCircle.radius
        const angle = vec2.angle(femoralLline, vec2.fromValues(0, 1))
        // const xRange =
        //   femoral.point1[0] < femoral.point2[0]
        //     ? {
        //         start: vec2.add(
        //           vec2.create(),
        //           femoral.point1,
        //           vec2.fromValues(r * Math.cos(angle), r * Math.sin(angle)),
        //         ),
        //         end: vec2.sub(
        //           vec2.create(),
        //           femoral.point2,
        //           vec2.fromValues(r * Math.cos(angle), r * Math.sin(angle)),
        //         ),
        //       }
        //     : {
        //         start: vec2.add(
        //           vec2.create(),
        //           femoral.point2,
        //           vec2.fromValues(r * Math.cos(angle), r * Math.sin(angle)),
        //         ),
        //         end: vec2.sub(
        //           vec2.create(),
        //           femoral.point1,
        //           vec2.fromValues(r * Math.cos(angle), r * Math.sin(angle)),
        //         ),
        //       }

        const xRange =
          femoral.point1[0] < femoral.point2[0]
            ? {
                start: femoral.point1,
                end: femoral.point2,
              }
            : {
                start: femoral.point2,
                end: femoral.point1,
              }
        // const yRange =
        //   femoral.point1[1] < femoral.point2[1]
        //     ? {
        //         start: femoral.point1[1] + r * Math.sin(angle),
        //         end: femoral.point2[1] - r * Math.sin(angle),
        //       }
        //     : {
        //         start: femoral.point2[1] + r * Math.sin(angle),
        //         end: femoral.point1[1] - r * Math.sin(angle),
        //       }
        //
        const p =
          position[0] < xRange.start[0]
            ? xRange.start
            : position[0] > xRange.end[0]
              ? xRange.end
              : position

        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralHeadCircle: {
                ...this.base.editableNeckHead.editableFemoralHeadCircle,
                position: p,
              },
            },
          },
        })
      })
      .with("neckRotate", () => {
        const b = boxToCenterSize(neckBox)
        // const r = rotate(neckCurrent, neckLast, b.center)
        const rotationPoint = vec2ApplyMat3(b.modelMatrix)(b.center)
        const r = rotate(neckHeadCurrent, neckHeadLast, rotationPoint)
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              modelMatrix: mat3.mul(
                mat3.create(),
                this.base.editableNeckHead.modelMatrix,
                r,
              ),
            },
          },
        })

        // return this.setOptions({
        //   base: {
        //     ...this.base,
        //     editableNeckHead: {
        //       ...this.base.editableNeckHead,
        //       editableFemoralNeck: {
        //         ...this.base.editableNeckHead.editableFemoralNeck,
        //         box: modifyBoxModelMatrix((m) =>
        //           mat3.multiply(mat3.create(), m, r),
        //         )(b),
        //       },
        //     },
        //   },
        // })
        // const b = boxToCenterSize(neckBox)
        // const r = rotate(neckCurrent, neckLast, b.center)
        // const modelMatrix = mat3.mul(
        //   mat3.create(),
        //   this.base.editableNeckHead.modelMatrix,
        //   r,
        // )
        // return this.setOptions({
        //   base: {
        //     ...this.base,
        //     editableNeckHead: { ...this.base.editableNeckHead, modelMatrix },
        //   },
        // })
      })
      .with("femoralRotate", () => {
        const rotationPoint = vec2.fromValues(
          (femoral.point1[0] + femoral.point2[0]) * 0.5,
          (femoral.point1[1] + femoral.point2[1]) * 0.5,
        )
        const r = rotate(neckHeadCurrent, neckHeadLast, rotationPoint)
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              modelMatrix: mat3.mul(
                mat3.create(),
                this.base.editableNeckHead.modelMatrix,
                r,
              ),
            },
          },
        })
      })
      .with("femoralPoint1", () => {
        const d = projection(femoralLline, neckHeadDelta)

        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeckCentralLine: {
                ...this.base.editableNeckHead.editableFemoralNeckCentralLine,
                point1: vec2.add(vec2.create(), femoral.point1, d),
              },
            },
          },
        })
      })
      .with("femoralPoint2", () => {
        const d = projection(femoralLline, neckHeadDelta)
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeckCentralLine: {
                ...this.base.editableNeckHead.editableFemoralNeckCentralLine,
                point2: vec2.add(vec2.create(), femoral.point2, d),
              },
            },
          },
        })
      })
      .with("neckPoint1", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                box: new BoxDiagonal(
                  vec2.add(vec2.create(), neckBoxDiagnal.leftTop, neckDelta),
                  neckBoxDiagnal.rightBottom,
                  neckBoxDiagnal.modelMatrix,
                ),
              },
            },
          },
        })
      })
      .with("neckPoint2", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                box: new BoxDiagonal(
                  vec2.fromValues(
                    neckBoxDiagnal.leftTop[0],
                    neckBoxDiagnal.leftTop[1] + neckDelta[1],
                  ),
                  vec2.fromValues(
                    neckBoxDiagnal.rightBottom[0] + neckDelta[0],
                    neckBoxDiagnal.rightBottom[1],
                  ),
                  neckBoxDiagnal.modelMatrix,
                ),
              },
            },
          },
        })
      })
      .with("neckPoint3", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                box: new BoxDiagonal(
                  neckBoxDiagnal.leftTop,
                  vec2.add(
                    vec2.create(),
                    neckBoxDiagnal.rightBottom,
                    neckDelta,
                  ),
                  neckBoxDiagnal.modelMatrix,
                ),
              },
            },
          },
        })
      })
      .with("neckPoint4", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                box: new BoxDiagonal(
                  vec2.fromValues(
                    neckBoxDiagnal.leftTop[0] + neckDelta[0],
                    neckBoxDiagnal.leftTop[1],
                  ),
                  vec2.fromValues(
                    neckBoxDiagnal.rightBottom[0],
                    neckBoxDiagnal.rightBottom[1] + neckDelta[1],
                  ),
                  neckBoxDiagnal.modelMatrix,
                ),
              },
            },
          },
        })
      })
      .with("neckLine12", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                box: new BoxDiagonal(
                  vec2.fromValues(
                    neckBoxDiagnal.leftTop[0],
                    neckBoxDiagnal.leftTop[1] + neckDelta[1],
                  ),
                  neckBoxDiagnal.rightBottom,
                  neckBoxDiagnal.modelMatrix,
                ),
              },
            },
          },
        })
      })
      .with("neckLine23", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                box: new BoxDiagonal(
                  neckBoxDiagnal.leftTop,
                  vec2.fromValues(
                    neckBoxDiagnal.rightBottom[0] + neckDelta[0],
                    neckBoxDiagnal.rightBottom[1],
                  ),
                  neckBoxDiagnal.modelMatrix,
                ),
              },
            },
          },
        })
      })
      .with("neckLine34", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                box: new BoxDiagonal(
                  neckBoxDiagnal.leftTop,
                  vec2.fromValues(
                    neckBoxDiagnal.rightBottom[0],
                    neckBoxDiagnal.rightBottom[1] + neckDelta[1],
                  ),
                  neckBoxDiagnal.modelMatrix,
                ),
              },
            },
          },
        })
      })
      .with("neckLine41", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableNeckHead: {
              ...this.base.editableNeckHead,
              editableFemoralNeck: {
                box: new BoxDiagonal(
                  vec2.fromValues(
                    neckBoxDiagnal.leftTop[0] + neckDelta[0],
                    neckBoxDiagnal.leftTop[1],
                  ),
                  neckBoxDiagnal.rightBottom,
                  neckBoxDiagnal.modelMatrix,
                ),
              },
            },
          },
        })
      })

      .with("shaftPoint1", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableFemoralShaftCentralLine: {
              ...this.base.editableFemoralShaftCentralLine,
              point1: current,
            },
          },
        })
      })
      .with("shaftPoint2", () => {
        return this.setOptions({
          base: {
            ...this.base,
            editableFemoralShaftCentralLine: {
              ...this.base.editableFemoralShaftCentralLine,
              point2: current,
            },
          },
        })
      })
      .with("shaftRotate", () => {
        const rotationPoint = vec2.fromValues(
          (shaft.point1[0] + shaft.point2[0]) * 0.5,
          (shaft.point1[1] + shaft.point2[1]) * 0.5,
        )
        const r = rotate(current, last, rotationPoint)
        const point1 = vec2ApplyMat3(r)(shaft.point1)
        const point2 = vec2ApplyMat3(r)(shaft.point2)
        return this.setOptions({
          base: {
            ...this.base,
            editableFemoralShaftCentralLine: { point1, point2 },
          },
        })
      })
      .with("shaftMove", () => {
        const point1 = vec2.add(vec2.create(), shaft.point1, delta)
        const point2 = vec2.add(vec2.create(), shaft.point2, delta)
        return this.setOptions({
          base: {
            ...this.base,
            editableFemoralShaftCentralLine: { point1, point2 },
          },
        })
      })
      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))
      .with(P.union("none", "scale"), () => this as RoiRightFemur)
      .otherwise(() => this)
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
