import { mat3, vec2, vec3, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { Point, generalPointSize } from "../geometry2d/point"
import { Line, generalLineWidth } from "../geometry2d/line"
import { BaseModel, GeneralZones, getPointRotation } from "../geometry2d/base"
import { updateClass } from "../geometry2d/utils"
import { Drag } from "../geometry2d/drag"
import {
  BaseModelResult,
  DrawingState,
  Entity2d,
  EntityOperationMode,
  MeasurelineBase,
  RoiFullBodyBase,
  RoiLeftFemurBase,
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
import { Tuple23 } from "../base"
import { follow, inRange, move, xFollow, yFollow } from "../common"
import { doIntersect, getX, onSegment } from "../math"
import { from } from "rxjs"

type RoiFullBodyOtherZone =
  | "head"
  | "upperFemur"
  | "upLeftLimbMove"
  | "upLeftLimbPoint1"
  | "upLeftLimbPoint2"
  | "upRightLimbMove"
  | "upRightLimbPoint1"
  | "upRightLimbPoint2"
  | "leftForearmMove"
  | "leftForearmPoint1"
  | "leftForearmPoint2"
  | "rightForearmMove"
  | "rightForearmPoint1"
  | "rightForearmPoint2"
  | "leftSpineMove"
  | "leftSpinePoint1"
  | "leftSpinePoint2"
  | "rightSpineMove"
  | "rightSpinePoint1"
  | "rightSpinePoint2"
  | "leftFemurMove"
  | "leftFemurPoint1"
  | "leftFemurPoint2"
  | "rightFemurMove"
  | "rightFemurPoint1"
  | "rightFemurPoint2"
  | "leftThighLine1Move"
  | "leftThighLine1Point1"
  | "leftThighLine1Point2"
  | "leftThighLine2Move"
  | "leftThighLine2Point1"
  | "leftThighLine2Point2"
  | "rightThighLine1Move"
  | "rightThighLine1Point1"
  | "rightThighLine1Point2"
  | "rightThighLine2Move"
  | "rightThighLine2Point1"
  | "rightThighLine2Point2"
  | "middleThighMove"
  | "middleThighPoint1"
  | "middleThighPoint2"

export type RoiFullBodyZone = RoiFullBodyOtherZone | GeneralZones
export class RoiFullBody extends Entity2d {
  constructor(
    public readonly base: RoiFullBodyBase,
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
    return this.base.vertices[10]!
  }
  toMorphogy = () => {
    const shown = false
    const hiden = true
    const y0 = this.base.vertices[7][1]
    const h = (this.base.vertices[9][1] - this.base.vertices[2][1]) * 0.2
    const y1 = y0 - h

    const y2 = y0 + 1.5 * h
    const y3 = y2 + 2 * h

    let x0Left = this.base.vertices[7][0]
    let x1Left = 0
    let x2Left = 0
    let x3Left = 0

    let x0Right = this.base.vertices[11][0]
    let x1Right = 0
    let x2Right = 0
    let x3Right = 0

    const color = vec4.fromValues(187, 38, 195, 1)
    // left 男
    let leftMale: BaseModelResult[] = [] as BaseModelResult[]
    if (y1 >= this.base.vertices[5][1]) {
      x1Left = getX(this.base.vertices[5], this.base.vertices[7])(y1)
      const left = {
        model: new Line(this.base.vertices[7], vec2.fromValues(x1Left, y1)),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      leftMale = [...leftMale, left]
    }
    if (y1 <= this.base.vertices[5][1]) {
      x1Left = getX(this.base.vertices[5], this.base.vertices[0])(y1)
      const left1 = {
        model: new Line(this.base.vertices[5], vec2.fromValues(x1Left, y1)),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      const left2 = {
        model: new Line(this.base.vertices[5], this.base.vertices[7]),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      leftMale = [...leftMale, left1, left2]
    }

    // right 男
    let rightMale: BaseModelResult[] = [] as BaseModelResult[]
    if (y1 >= this.base.vertices[6][1]) {
      x1Right = getX(this.base.vertices[6], this.base.vertices[11])(y1)
      const right = {
        model: new Line(this.base.vertices[11], vec2.fromValues(x1Right, y1)),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      rightMale = [...rightMale, right]
    }
    if (y1 <= this.base.vertices[6][1]) {
      x1Right = getX(this.base.vertices[6], this.base.vertices[4])(y1)
      const right1 = {
        model: new Line(this.base.vertices[6], vec2.fromValues(x1Right, y1)),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      const right2 = {
        model: new Line(this.base.vertices[6], this.base.vertices[11]),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      rightMale = [...rightMale, right1, right2]
    }

    // left 女
    let leftFemale: BaseModelResult[] = [] as BaseModelResult[]

    if (y2 >= this.base.vertices[12][1]) {
      x2Left = getX(this.base.vertices[12], this.base.vertices[15])(y2)
      x3Left = getX(this.base.vertices[12], this.base.vertices[15])(y3)
      const left = {
        model: new Line(
          vec2.fromValues(x3Left, y3),
          vec2.fromValues(x2Left, y2),
        ),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      leftFemale = [...leftFemale, left]
    }

    if (y3 <= this.base.vertices[12][1]) {
      x2Left = getX(this.base.vertices[12], this.base.vertices[7])(y2)
      x3Left = getX(this.base.vertices[12], this.base.vertices[7])(y3)
      const left = {
        model: new Line(
          vec2.fromValues(x2Left, y2),
          vec2.fromValues(x3Left, y3),
        ),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      leftFemale = [...leftFemale, left]
    }

    if (y3 > this.base.vertices[12][1] && y2 < this.base.vertices[12][1]) {
      x2Left = getX(this.base.vertices[12], this.base.vertices[7])(y2)
      x3Left = getX(this.base.vertices[12], this.base.vertices[15])(y3)

      const left1 = {
        model: new Line(vec2.fromValues(x2Left, y2), this.base.vertices[12]),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      const left2 = {
        model: new Line(vec2.fromValues(x3Left, y3), this.base.vertices[12]),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      leftFemale = [...leftFemale, left1, left2]
    }

    // right 女
    let rightFemale: BaseModelResult[] = [] as BaseModelResult[]
    if (y2 >= this.base.vertices[14][1]) {
      x2Right = getX(this.base.vertices[14], this.base.vertices[17])(y2)
      x3Right = getX(this.base.vertices[14], this.base.vertices[17])(y3)
      const right = {
        model: new Line(
          vec2.fromValues(x3Right, y3),
          vec2.fromValues(x2Right, y2),
        ),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      rightFemale = [...rightFemale, right]
    }

    if (y3 <= this.base.vertices[14][1]) {
      x2Right = getX(this.base.vertices[14], this.base.vertices[11])(y2)
      x3Right = getX(this.base.vertices[14], this.base.vertices[11])(y3)
      const right = {
        model: new Line(
          vec2.fromValues(x2Right, y2),
          vec2.fromValues(x3Right, y3),
        ),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      rightFemale = [...rightFemale, right]
    }

    if (y3 > this.base.vertices[14][1] && y2 < this.base.vertices[14][1]) {
      x2Right = getX(this.base.vertices[14], this.base.vertices[11])(y2)
      x3Right = getX(this.base.vertices[14], this.base.vertices[17])(y3)

      const right1 = {
        model: new Line(vec2.fromValues(x2Right, y2), this.base.vertices[14]),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      const right2 = {
        model: new Line(vec2.fromValues(x3Right, y3), this.base.vertices[14]),
        zone: "none",
        isHiden: shown,
        group: [],
      }
      rightFemale = [...rightFemale, right1, right2]
    }

    const lr = [
      {
        model: new Line(
          vec2.fromValues(x0Left, y0),
          vec2.fromValues(x0Right, y0),
        ),
        zone: "none",
        isHiden: shown,
        group: [],
      },
      {
        model: new Line(
          vec2.fromValues(x1Left, y1),
          vec2.fromValues(x1Right, y1),
        ),
        zone: "none",
        isHiden: shown,
        group: [],
      },
      {
        model: new Line(
          vec2.fromValues(x2Left, y2),
          vec2.fromValues(x2Right, y2),
        ),
        zone: "none",
        isHiden: shown,
        group: [],
      },
      {
        model: new Line(
          vec2.fromValues(x3Left, y3),
          vec2.fromValues(x3Right, y3),
        ),
        zone: "none",
        isHiden: shown,
        group: [],
      },
    ]
    const models = [
      ...lr,
      ...leftMale,
      ...leftFemale,
      ...rightMale,
      ...rightFemale,
    ].map((x) => ({ ...x, color }))
    const male = [
      vec2.fromValues(x1Left, y1),
      vec2.fromValues(x1Right, y1),
      vec2.fromValues(x0Right, y0),
      vec2.fromValues(x0Left, y0),
    ]
    const female = [
      vec2.fromValues(x2Left, y2),
      vec2.fromValues(x2Right, y2),
      vec2.fromValues(x3Right, y3),
      vec2.fromValues(x3Left, y3),
    ]
    return { models, male, female }
  }

  baseModels(
    mode: EntityOperationMode,
    fixedSize: (s: number) => number = (s) => s,
  ): BaseModelResult[] {
    const shown = false
    const hiden = true
    const rotateModels: BaseModelResult[] = []
    const shownModels: BaseModelResult[] = []

    const toMovePoint12 = (
      zone: string,
      point1: vec2,
      point2: vec2,
      group: string[] = [],
    ): BaseModelResult[] => {
      return [
        {
          model: new Point(
            point1,
            {
              start: 0,
              end: fixedSize(generalPointSize),
            },
            {
              start: 0,
              end: fixedSize(generalPointSize),
            },
          ),
          zone: zone + "Point1",
          isHiden: shown,
          group: [zone + "Point1", zone + "Point2", zone + "Move", ...group],
        },
        {
          model: new Point(
            point2,
            {
              start: 0,
              end: fixedSize(generalPointSize),
            },
            {
              start: 0,
              end: fixedSize(generalPointSize),
            },
          ),
          zone: zone + "Point2",
          isHiden: shown,
          group: [zone + "Point1", zone + "Point2", zone + "Move", ...group],
        },

        {
          model: new Line(point1, point2, fixedSize(generalLineWidth)),
          zone: zone + "Move",
          isHiden: shown,
          group: [zone + "Point1", zone + "Point2", zone + "Move", ...group],
        },
      ]
    }

    const moveModels: BaseModelResult[] = [
      {
        model: new Line(
          this.base.vertices[this.base.head[0]]!,
          this.base.vertices[this.base.head[4]]!,
          fixedSize(generalLineWidth),
        ),
        zone: "head",
        isHiden: shown,
        group: ["head"],
      },
      {
        model: new Line(
          this.base.vertices[this.base.upperFemur[0]]!,
          this.base.vertices[this.base.upperFemur[4]]!,
          fixedSize(generalLineWidth),
        ),
        zone: "upperFemur",
        isHiden: shown,
        group: ["upperFemur"],
      },

      ...toMovePoint12(
        "upLeftLimb",
        this.base.vertices[this.base.upLeftLimb[0]]!,
        this.base.vertices[this.base.upLeftLimb[1]]!,
      ),
      ...toMovePoint12(
        "upRightLimb",
        this.base.vertices[this.base.upRightLimb[0]]!,
        this.base.vertices[this.base.upRightLimb[1]]!,
      ),

      ...toMovePoint12(
        "leftForearm",
        this.base.vertices[this.base.leftForearm[0]]!,
        this.base.vertices[this.base.leftForearm[1]]!,
      ),
      ...toMovePoint12(
        "rightForearm",
        this.base.vertices[this.base.rightForearm[0]]!,
        this.base.vertices[this.base.rightForearm[1]]!,
      ),
      ...toMovePoint12(
        "leftSpine",
        this.base.vertices[this.base.leftSpine[0]]!,
        this.base.vertices[this.base.leftSpine[1]]!,
      ),

      ...toMovePoint12(
        "rightSpine",
        this.base.vertices[this.base.rightSpine[0]]!,
        this.base.vertices[this.base.rightSpine[1]]!,
      ),

      ...toMovePoint12(
        "leftFemur",
        this.base.vertices[this.base.leftFemur[0]]!,
        this.base.vertices[this.base.leftFemur[1]]!,
      ),
      ...toMovePoint12(
        "rightFemur",
        this.base.vertices[this.base.rightFemur[0]]!,
        this.base.vertices[this.base.rightFemur[1]]!,
      ),
      ...toMovePoint12(
        "leftThighLine1",
        this.base.vertices[this.base.leftThigh[0]]!,
        this.base.vertices[this.base.leftThigh[1]]!,
      ),
      ...toMovePoint12(
        "leftThighLine2",
        this.base.vertices[this.base.leftThigh[1]]!,
        this.base.vertices[this.base.leftThigh[2]]!,
      ),

      ...toMovePoint12(
        "rightThighLine1",
        this.base.vertices[this.base.rightThigh[0]]!,
        this.base.vertices[this.base.rightThigh[1]]!,
      ),
      ...toMovePoint12(
        "rightThighLine2",
        this.base.vertices[this.base.rightThigh[1]]!,
        this.base.vertices[this.base.rightThigh[2]]!,
      ),

      ...toMovePoint12(
        "middleThigh",
        this.base.vertices[this.base.middleThigh[0]]!,
        this.base.vertices[this.base.middleThigh[1]]!,
      ),
    ]

    return match(mode)
      .with("general", () => [...rotateModels, ...moveModels])
      .with("move", () => [
        ...rotateModels.map((m) => ({ ...m, zone: "none" })),
        ...moveModels,
      ])
      .with("rotate", () => [
        ...rotateModels,
        ...moveModels.map((m) => ({ ...m, zone: "none" })),
      ])
      .with("shown", () => [
        ...shownModels,
        ...moveModels.map((m) => ({ ...m, zone: "none" })),
        ...this.toMorphogy().models,
      ])
      .exhaustive()
  }

  setOptions(o: Partial<RoiFullBody>) {
    const update = updateClass<RoiFullBody>(
      (x) =>
        new RoiFullBody(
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
    return new RoiFullBody(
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

  editOnMove(hotZone: RoiFullBodyZone, drag: Drag): Entity2d {
    const current = vec2ApplyInverMat3(this.modelMatrix)(drag.current)
    const last = vec2ApplyInverMat3(this.modelMatrix)(drag.last)
    const delta = vec2.sub(vec2.create(), current, last)
    const updateVertices = (indices: number[]) => {
      const vertices = this.base.vertices.slice() as Tuple23<vec2>
      indices.forEach((i) => {
        vertices[i] = vec2.add(vec2.create(), vertices[i]!, delta)
      })
      return this.setOptions({ base: { ...this.base, vertices } })
    }
    const yDelta = vec2.fromValues(0, delta[1])
    const xDelta = vec2.fromValues(delta[0], 0)
    const xMove = move(xDelta)
    const yMove = move(yDelta)
    const update =
      (indices: number[]) =>
      (f: (p: vec2) => vec2) =>
      (limit: (p: vec2) => vec2 | boolean) => {
        const vertices = this.base.vertices.slice() as Tuple23<vec2>

        indices.forEach((i) => {
          const v = vertices[i]!
          const first = f(vertices[i]!)
          const second = limit(first)
          vertices[i] = match(second)
            .with(true, () => v)
            .with(false, () => first)
            .otherwise(() => second as vec2)
        })
        return this.setOptions({ base: { ...this.base, vertices } })
      }
    return match(hotZone)
      .with("head", () => {
        return update(this.base.head)(yFollow(current))((p: vec2) => {
          const yMax = this.base.vertices[5][1]
          return vec2.fromValues(p[0], Math.min(p[1], yMax))
        })
      })
      .with("upperFemur", () => {
        return update(this.base.upperFemur)(yFollow(current))((p: vec2) => {
          const yMin = Math.max(
            this.base.vertices[5][1],
            this.base.vertices[6][1],
          )
          const yMax = this.base.vertices[13][1]
          return vec2.fromValues(p[0], inRange([yMin, yMax])(p[1]))
        })
      })

      .with("upLeftLimbMove", () => {
        const f = xMove
        return update(this.base.upLeftLimb)(f)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[4]),
              f(this.base.vertices[6]),
              this.base.vertices[3],
              this.base.vertices[10],
            ) ||
            doIntersect(
              f(this.base.vertices[4]),
              f(this.base.vertices[6]),
              this.base.vertices[7],
              this.base.vertices[11],
            ) ||
            f(this.base.vertices[4])[0] < this.base.vertices[3][0]
          )
        })
      })
      .with("upLeftLimbPoint1", () => {
        return update([this.base.upLeftLimb[0]])(xFollow(current))(
          (p: vec2) => {
            const xMin = this.base.vertices[3][0]
            return vec2.fromValues(Math.max(p[0], xMin), p[1])
          },
        )
      })
      .with(P.union("upLeftLimbPoint2", "leftForearmPoint1"), () => {
        return update([this.base.upLeftLimb[1]])(move(delta))((p: vec2) => {
          return (
            doIntersect(
              p,
              this.base.vertices[4],
              this.base.vertices[10],
              this.base.vertices[11],
            ) ||
            doIntersect(
              p,
              this.base.vertices[11],
              this.base.vertices[3],
              this.base.vertices[4],
            ) ||
            doIntersect(
              p,
              this.base.vertices[4],
              this.base.vertices[3],
              this.base.vertices[10],
            )
          )
        })
      })

      .with("upRightLimbMove", () => {
        const f = xMove
        return update(this.base.upRightLimb)(f)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[0]),
              f(this.base.vertices[5]),
              this.base.vertices[1],
              this.base.vertices[8],
            ) ||
            doIntersect(
              f(this.base.vertices[0]),
              f(this.base.vertices[5]),
              this.base.vertices[7],
              this.base.vertices[11],
            ) ||
            f(this.base.vertices[0])[0] > this.base.vertices[1][0]
          )
        })
      })
      .with("upRightLimbPoint1", () => {
        return update([this.base.upRightLimb[0]])(xMove)((p: vec2) => {
          const xMax = this.base.vertices[1][0]
          return vec2.fromValues(Math.min(p[0], xMax), p[1])
        })
      })
      .with(P.union("upRightLimbPoint2", "rightForearmPoint1"), () => {
        return update([this.base.upRightLimb[1]])(move(delta))((p: vec2) => {
          return (
            doIntersect(
              p,
              this.base.vertices[7],
              this.base.vertices[0],
              this.base.vertices[1],
            ) ||
            doIntersect(
              p,
              this.base.vertices[0],
              this.base.vertices[7],
              this.base.vertices[8],
            ) ||
            doIntersect(
              p,
              this.base.vertices[7],
              this.base.vertices[1],
              this.base.vertices[8],
            )
          )
        })
      })
      .with("leftForearmMove", () => {
        const f = xMove
        return update(this.base.leftForearm)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[6]),
              f(this.base.vertices[11]),
              this.base.vertices[3],
              this.base.vertices[10],
            ) ||
            doIntersect(
              f(this.base.vertices[6]),
              f(this.base.vertices[11]),
              this.base.vertices[3],
              this.base.vertices[4],
            ) ||
            f(this.base.vertices[11])[0] < this.base.vertices[10][0]
          )
        })
      })

      .with("leftForearmPoint2", () => {
        return update([this.base.leftForearm[1]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[10][0]
          return vec2.fromValues(Math.max(p[0], xMin), p[1])
        })
      })

      .with("rightForearmMove", () => {
        const f = xMove
        return update(this.base.rightForearm)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[5]),
              f(this.base.vertices[7]),
              this.base.vertices[1],
              this.base.vertices[8],
            ) ||
            doIntersect(
              f(this.base.vertices[5]),
              f(this.base.vertices[7]),
              this.base.vertices[0],
              this.base.vertices[1],
            ) ||
            f(this.base.vertices[7])[0] > this.base.vertices[8][0]
          )
        })
      })

      .with("rightForearmPoint2", () => {
        return update([this.base.rightForearm[1]])(xMove)((p: vec2) => {
          const xMax = this.base.vertices[8][0]
          return vec2.fromValues(Math.min(p[0], xMax), p[1])
        })
      })
      .with("leftSpineMove", () => {
        const f = xMove
        return update(this.base.leftSpine)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[3]),
              f(this.base.vertices[10]),
              this.base.vertices[1],
              this.base.vertices[8],
            ) ||
            doIntersect(
              f(this.base.vertices[3]),
              f(this.base.vertices[10]),
              this.base.vertices[4],
              this.base.vertices[6],
            ) ||
            doIntersect(
              f(this.base.vertices[3]),
              f(this.base.vertices[10]),
              this.base.vertices[6],
              this.base.vertices[11],
            ) ||
            f(this.base.vertices[3])[0] < this.base.vertices[1][0] ||
            f(this.base.vertices[3])[0] > this.base.vertices[4][0] ||
            f(this.base.vertices[10])[0] < this.base.vertices[8][0] ||
            f(this.base.vertices[10])[0] > this.base.vertices[11][0]
          )
        })
      })
      .with("leftSpinePoint1", () => {
        return update([this.base.leftSpine[0]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[2][0]
          const xMax = this.base.vertices[4][0]
          return vec2.fromValues(inRange([xMin, xMax])(p[0]), p[1])
        })
      })
      .with("leftSpinePoint2", () => {
        return update([this.base.leftSpine[1]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[8][0]
          const xMax = this.base.vertices[11][0]
          return vec2.fromValues(inRange([xMin, xMax])(p[0]), p[1])
        })
      })

      .with("rightSpineMove", () => {
        const f = xMove
        return update(this.base.rightSpine)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[1]),
              f(this.base.vertices[8]),
              this.base.vertices[3],
              this.base.vertices[10],
            ) ||
            doIntersect(
              f(this.base.vertices[1]),
              f(this.base.vertices[8]),
              this.base.vertices[0],
              this.base.vertices[5],
            ) ||
            doIntersect(
              f(this.base.vertices[1]),
              f(this.base.vertices[8]),
              this.base.vertices[5],
              this.base.vertices[7],
            ) ||
            f(this.base.vertices[1])[0] < this.base.vertices[0][0] ||
            f(this.base.vertices[1])[0] > this.base.vertices[3][0] ||
            f(this.base.vertices[8])[0] < this.base.vertices[7][0] ||
            f(this.base.vertices[8])[0] > this.base.vertices[10][0]
          )
        })
      })
      .with("rightSpinePoint1", () => {
        return update([this.base.rightSpine[0]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[0][0]
          const xMax = this.base.vertices[2][0]
          return vec2.fromValues(inRange([xMin, xMax])(p[0]), p[1])
        })
      })
      .with("rightSpinePoint2", () => {
        return update([this.base.rightSpine[1]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[7][0]
          const xMax = this.base.vertices[10][0]
          return vec2.fromValues(inRange([xMin, xMax])(p[0]), p[1])
        })
      })

      .with("leftFemurMove", () => {
        const f = xMove
        return update(this.base.leftFemur)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[11]),
              f(this.base.vertices[13]),
              this.base.vertices[7],
              this.base.vertices[12],
            ) ||
            doIntersect(
              f(this.base.vertices[11]),
              f(this.base.vertices[13]),
              this.base.vertices[12],
              this.base.vertices[15],
            ) ||
            doIntersect(
              f(this.base.vertices[11]),
              f(this.base.vertices[13]),
              this.base.vertices[14],
              this.base.vertices[17],
            ) ||
            f(this.base.vertices[11])[0] < this.base.vertices[10][0] ||
            doIntersect(
              f(this.base.vertices[7]),
              f(this.base.vertices[13]),
              this.base.vertices[14],
              this.base.vertices[17],
            ) ||
            doIntersect(
              this.base.vertices[7],
              f(this.base.vertices[13]),
              this.base.vertices[12],
              this.base.vertices[15],
            )
          )
        })
      })
      .with("leftFemurPoint1", () => {
        return update([this.base.leftFemur[0]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[10][0]
          return vec2.fromValues(Math.max(p[0], xMin), p[1])
        })
      })
      .with(
        P.union("leftFemurPoint2", "rightFemurPoint2", "middleThighPoint1"),
        () => {
          return update([this.base.leftFemur[1]])(move(delta))((p: vec2) => {
            return (
              doIntersect(
                p,
                this.base.vertices[16],
                this.base.vertices[7],
                this.base.vertices[11],
              ) ||
              doIntersect(
                p,
                this.base.vertices[7],
                this.base.vertices[11],
                this.base.vertices[14],
              ) ||
              doIntersect(
                p,
                this.base.vertices[7],
                this.base.vertices[14],
                this.base.vertices[17],
              ) ||
              doIntersect(
                p,
                this.base.vertices[7],
                this.base.vertices[12],
                this.base.vertices[15],
              ) ||
              doIntersect(
                p,
                this.base.vertices[7],
                this.base.vertices[15],
                this.base.vertices[17],
              ) ||
              doIntersect(
                p,
                this.base.vertices[11],
                this.base.vertices[7],
                this.base.vertices[12],
              ) ||
              doIntersect(
                p,
                this.base.vertices[11],
                this.base.vertices[12],
                this.base.vertices[15],
              ) ||
              doIntersect(
                p,
                this.base.vertices[11],
                this.base.vertices[14],
                this.base.vertices[17],
              )
            )
          })
        },
      )

      .with("rightFemurMove", () => {
        const f = xMove
        return update(this.base.rightFemur)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[7]),
              f(this.base.vertices[13]),
              this.base.vertices[11],
              this.base.vertices[14],
            ) ||
            doIntersect(
              f(this.base.vertices[7]),
              f(this.base.vertices[13]),
              this.base.vertices[14],
              this.base.vertices[17],
            ) ||
            doIntersect(
              f(this.base.vertices[7]),
              f(this.base.vertices[13]),
              this.base.vertices[12],
              this.base.vertices[15],
            ) ||
            f(this.base.vertices[7])[0] > this.base.vertices[8][0] ||
            doIntersect(
              this.base.vertices[11],
              f(this.base.vertices[13]),
              this.base.vertices[12],
              this.base.vertices[15],
            ) ||
            doIntersect(
              this.base.vertices[11],
              f(this.base.vertices[13]),
              this.base.vertices[7],
              this.base.vertices[12],
            )
          )
        })
      })
      .with("rightFemurPoint1", () => {
        return update([this.base.rightFemur[0]])(xMove)((p: vec2) => {
          const xMax = this.base.vertices[8][0]
          return vec2.fromValues(Math.min(p[0], xMax), p[1])
        })
      })

      .with(P.union("leftThighLine1Move", "leftThighLine2Move"), () => {
        const f = xMove
        return update(this.base.leftThigh)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[11]),
              f(this.base.vertices[14]),
              this.base.vertices[13],
              this.base.vertices[16],
            ) ||
            doIntersect(
              f(this.base.vertices[14]),
              f(this.base.vertices[17]),
              this.base.vertices[13],
              this.base.vertices[16],
            ) ||
            doIntersect(
              f(this.base.vertices[14]),
              f(this.base.vertices[17]),
              this.base.vertices[11],
              this.base.vertices[13],
            ) ||
            f(this.base.vertices[11])[0] < this.base.vertices[10][0] ||
            f(this.base.vertices[17])[0] < this.base.vertices[16][0]
          )
        })
      })
      .with("leftThighLine1Point1", () => {
        return update([this.base.leftThigh[0]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[10][0]
          return vec2.fromValues(Math.max(xMin, p[0]), p[1])
        })
      })
      .with(P.union("leftThighLine1Point2", "leftThighLine2Point1"), () => {
        return update([this.base.leftThigh[1]])(move(delta))((p: vec2) => {
          return (
            doIntersect(
              p,
              this.base.vertices[17],
              this.base.vertices[11],
              this.base.vertices[13],
            ) ||
            doIntersect(
              p,
              this.base.vertices[17],
              this.base.vertices[13],
              this.base.vertices[16],
            )
          )
        })
      })

      .with("leftThighLine2Point2", () => {
        return update([this.base.leftThigh[2]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[16][0]
          return vec2.fromValues(Math.max(xMin, p[0]), p[1])
        })
      })

      .with(P.union("rightThighLine1Move", "rightThighLine2Move"), () => {
        const f = xMove
        return update(this.base.rightThigh)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[7]),
              f(this.base.vertices[12]),
              this.base.vertices[13],
              this.base.vertices[16],
            ) ||
            doIntersect(
              f(this.base.vertices[12]),
              f(this.base.vertices[15]),
              this.base.vertices[13],
              this.base.vertices[16],
            ) ||
            doIntersect(
              f(this.base.vertices[12]),
              f(this.base.vertices[15]),
              this.base.vertices[7],
              this.base.vertices[13],
            ) ||
            f(this.base.vertices[7])[0] > this.base.vertices[8][0] ||
            f(this.base.vertices[15])[0] > this.base.vertices[16][0]
          )
        })
      })
      .with("rightThighLine1Point1", () => {
        return update([this.base.rightThigh[0]])(xMove)((p: vec2) => {
          const xMax = this.base.vertices[8][0]
          return vec2.fromValues(Math.min(xMax, p[0]), p[1])
        })
      })
      .with(P.union("rightThighLine1Point2", "rightThighLine2Point1"), () => {
        return update([this.base.rightThigh[1]])(move(delta))((p: vec2) => {
          return (
            doIntersect(
              p,
              this.base.vertices[15],
              this.base.vertices[7],
              this.base.vertices[13],
            ) ||
            doIntersect(
              p,
              this.base.vertices[15],
              this.base.vertices[13],
              this.base.vertices[16],
            )
          )
        })
      })
      .with("rightThighLine2Point2", () => {
        return update([this.base.rightThigh[2]])(xMove)((p: vec2) => {
          const xMax = this.base.vertices[16][0]
          return vec2.fromValues(Math.min(xMax, p[0]), p[1])
        })
      })

      .with("middleThighMove", () => {
        const f = xMove
        return update(this.base.middleThigh)(xMove)((p: vec2) => {
          return (
            doIntersect(
              f(this.base.vertices[13]),
              f(this.base.vertices[16]),
              this.base.vertices[7],
              this.base.vertices[12],
            ) ||
            doIntersect(
              f(this.base.vertices[13]),
              f(this.base.vertices[16]),
              this.base.vertices[12],
              this.base.vertices[15],
            ) ||
            doIntersect(
              f(this.base.vertices[13]),
              f(this.base.vertices[16]),
              this.base.vertices[11],
              this.base.vertices[14],
            ) ||
            doIntersect(
              f(this.base.vertices[13]),
              f(this.base.vertices[16]),
              this.base.vertices[14],
              this.base.vertices[17],
            ) ||
            f(this.base.vertices[16])[0] > this.base.vertices[17][0] ||
            f(this.base.vertices[16])[0] < this.base.vertices[15][0] ||
            doIntersect(
              f(this.base.vertices[13]),
              this.base.vertices[7],
              this.base.vertices[12],
              this.base.vertices[15],
            ) ||
            doIntersect(
              f(this.base.vertices[13]),
              this.base.vertices[11],
              this.base.vertices[14],
              this.base.vertices[17],
            )
          )
        })
      })

      .with("middleThighPoint2", () => {
        return update([this.base.middleThigh[1]])(xMove)((p: vec2) => {
          const xMin = this.base.vertices[15][0]
          const xMax = this.base.vertices[17][0]
          return vec2.fromValues(inRange([xMin, xMax])(p[0]), p[1])
        })
      })

      .with("move", () => this.editOnMoveOnMove(drag))
      .with("rotate", () => this.editOnRotationOnMove(drag))
      .with(P.union("none", "scale"), () => this as RoiFullBody)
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
