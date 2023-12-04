import { mat3, vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"
import { Point } from "../geometry2d/point"
import { Line } from "../geometry2d/line"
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
import { Tuple19 } from "../base"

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
  | "rightLimbMove"
  | "rightLimbPoint1"
  | "rightLimbPoint2"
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

  baseModels(mode: EntityOperationMode): BaseModelResult[] {
    const shown = false
    const hiden = true
    const rotateModels: BaseModelResult[] = []
    const shownModels: BaseModelResult[] = []

    const toMovePoint12 = (
      zone: string,
      point1: vec2,
      point2: vec2,
    ): BaseModelResult[] => {
      return [
        {
          model: new Point(point1),
          zone: zone + "Point1",
          isHiden: shown,
        },
        {
          model: new Point(point2),
          zone: zone + "Point2",
          isHiden: shown,
        },
        {
          model: new Line(point1, point2),
          zone: zone + "Move",
          isHiden: shown,
        },
      ]
    }

    const moveModels: BaseModelResult[] = [
      {
        model: new Line(
          this.base.vertices[this.base.head[0]]!,
          this.base.vertices[this.base.head[4]]!,
        ),
        zone: "head",
        isHiden: shown,
      },
      {
        model: new Line(
          this.base.vertices[this.base.upperFemur[0]]!,
          this.base.vertices[this.base.upperFemur[4]]!,
        ),
        zone: "upperFemur",
        isHiden: shown,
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
        "rightLimb",
        this.base.vertices[this.base.rightLimb[0]]!,
        this.base.vertices[this.base.rightLimb[1]]!,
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
      .with("shown", () => [...shownModels])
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
      const vertices = this.base.vertices.slice() as Tuple19<vec2>
      indices.forEach((i) => {
        vertices[i] = vec2.add(vec2.create(), vertices[i]!, delta)
      })
      return this.setOptions({ base: { ...this.base, vertices } })
    }
    const yDelta = vec2.fromValues(0, delta[1])
    const xDelta = vec2.fromValues(delta[0], 0)
    const move = (d: vec2) => (p: vec2) => vec2.add(vec2.create(), p, d)

    const xMove = move(xDelta)
    const yMove = move(yDelta)
    const update = (indices: number[]) => (f: (p: vec2) => vec2) => {
      const vertices = this.base.vertices.slice() as Tuple19<vec2>
      indices.forEach((i) => {
        vertices[i] = f(vertices[i]!)
      })
      return this.setOptions({ base: { ...this.base, vertices } })
    }


    return match(hotZone)
      .with("head", () => {
        // const lim = this.base.vertices[this.base.head[1]]! - this.base.vertices[]
        return updateVertices(this.base.head)
      })
      .with("upperFemur", () => {
        return updateVertices(this.base.upperFemur)
      })

      .with("upLeftLimbMove", () => {
        return updateVertices(this.base.upLeftLimb)
      })
      .with("upLeftLimbPoint1", () => {
        return updateVertices([this.base.upLeftLimb[0]])
      })
      .with("upLeftLimbPoint2", () => {
        return updateVertices([this.base.upLeftLimb[1]])
      })

      .with("upRightLimbMove", () => {
        return updateVertices(this.base.upRightLimb)
      })
      .with("upRightLimbPoint1", () => {
        return updateVertices([this.base.upRightLimb[0]])
      })
      .with("upRightLimbPoint2", () => {
        return updateVertices([this.base.upRightLimb[1]])
      })

      .with("leftFemurMove", () => {
        return updateVertices(this.base.leftFemur)
      })
      .with("leftFemurPoint1", () => {
        return updateVertices([this.base.leftFemur[0]])
      })
      .with("leftFemurPoint2", () => {
        return updateVertices([this.base.leftFemur[1]])
      })

      .with("rightFemurMove", () => {
        return updateVertices(this.base.rightFemur)
      })
      .with("rightFemurPoint1", () => {
        return updateVertices([this.base.rightFemur[0]])
      })
      .with("rightFemurPoint2", () => {
        return updateVertices([this.base.rightFemur[1]])
      })

      .with("leftThighLine1Move", () => {
        return updateVertices([this.base.leftThigh[0], this.base.leftThigh[1]])
      })
      .with("leftThighLine1Point1", () => {
        return updateVertices([this.base.leftThigh[0]])
      })
      .with("leftThighLine1Point2", () => {
        return updateVertices([this.base.leftThigh[1]])
      })

      .with("leftThighLine2Move", () => {
        return updateVertices([this.base.leftThigh[1], this.base.leftThigh[2]])
      })
      .with("leftThighLine2Point1", () => {
        return updateVertices([this.base.leftThigh[1]])
      })
      .with("leftThighLine2Point2", () => {
        return updateVertices([this.base.leftThigh[2]])
      })

      .with("rightThighLine1Move", () => {
        return updateVertices([
          this.base.rightThigh[0],
          this.base.rightThigh[1],
        ])
      })
      .with("rightThighLine1Point1", () => {
        return updateVertices([this.base.rightThigh[0]])
      })
      .with("rightThighLine1Point2", () => {
        return updateVertices([this.base.rightThigh[1]])
      })

      .with("rightThighLine2Move", () => {
        return updateVertices([
          this.base.rightThigh[1],
          this.base.rightThigh[2],
        ])
      })
      .with("rightThighLine2Point1", () => {
        return updateVertices([this.base.rightThigh[1]])
      })
      .with("rightThighLine2Point2", () => {
        return updateVertices([this.base.rightThigh[2]])
      })

      .with("middleThighMove", () => {
        return updateVertices(this.base.middleThigh)
      })
      .with("middleThighPoint1", () => {
        return updateVertices([this.base.middleThigh[0]])
      })
      .with("middleThighPoint2", () => {
        return updateVertices([this.base.middleThigh[1]])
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
