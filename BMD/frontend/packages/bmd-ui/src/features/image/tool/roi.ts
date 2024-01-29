import {
  ForearmRoi,
  FullBodyRoi,
  HandRoi,
  ImageRoi,
  LateralSpineRoi,
  LeftFemurRoi,
  OrthopedicHipRoi,
  OrthopedicKneeRoi,
  OrthostaticSpineRoi,
  RightFemurRoi,
  WaterModelRoi,
} from "@schema/analysis/analysis-roi-schema"
import { match, P } from "ts-pattern"
import { mat3, mat4, vec2, vec3 } from "gl-matrix"
import { RoiLeftFemur } from "./roi-left-femur"
import {
  Entity2d,
  EntityName,
  RoiForearmBase,
  RoiFullBodyBase,
  RoiHandBase,
  RoiLateralSpineBase,
  RoiOrthopedicHipBase,
  RoiOrthopedicKneeBase,
  RoiOrthostaticBase,
  RoiWaterModelBase,
} from "./entity2d"
import { Box, BoxCenterSize, boxPoints } from "../geometry2d/box"
import { Measureline } from "./measureline"
import { ImageMeta, Tuple2, Tuple23, Tuple3, Tuple4, Tuple5 } from "../base"
import { RoiOrthostatic } from "@features/image/tool/roi-orthostatic-spine.ts"
import {
  RoiForearm,
  sortForearm2,
  sortForearmVec2,
} from "@features/image/tool/roi-forearm.ts"
import { RoiOrthopedicKnee } from "@features/image/tool/roi-orthopedic-knee.ts"
import { RoiHand } from "@features/image/tool/roi-hand.ts"
import { RoiRightFemur } from "./roi-right-femur"
import { RoiOrthopedicHip } from "@features/image/tool/roi-orthopedic-hip.ts"
import { RoiFullBody } from "./roi-full-body"
import { orientation } from "../math"
import { Sex } from "@schema/patient/patient-item-schema"
import { RoiLateralSpine } from "@features/image/tool/roi-lateral-spine.ts"
import { RoiWaterMdodel } from "./roi-water-model"

type V2 = { X: number; Y: number }

export type EntityRoi =
  | RoiLeftFemur
  | RoiForearm
  | RoiHand
  | RoiOrthopedicKnee
  | RoiOrthostatic
  | RoiRightFemur
  | RoiOrthopedicHip
  | RoiFullBody
  | RoiLateralSpine
  | RoiWaterMdodel

export const world2ToWorld3 = (w2: vec2) => vec3.fromValues(w2[0], 800, w2[1])
export const world3ToWorld2 = (w3: vec3) => vec2.fromValues(w3[0], w3[2])

const defaultEntity = new Measureline(
  {
    name: EntityName.measureline,
    point1: vec2.create(),
    point2: vec2.create(),
  },
  "default",
)
const toVec2 = (v: V2) => vec2.fromValues(v.X, v.Y)
const toV2 = (v: vec2): V2 => ({ X: v[0], Y: v[1] })

export const sortBoxPoints = (rect: {
  p1: vec2
  p2: vec2
  p3: vec2
  p4: vec2
}) => {
  // 左上，右上，左下，右下
  const ps: [vec2, vec2, vec2, vec2] = [
    rect.p1,
    rect.p2,
    rect.p3,
    rect.p4,
  ].sort((a, b) => a[1] - b[1]) as [vec2, vec2, vec2, vec2]

  const [p1, p2] = [ps[0], ps[1]].sort((a, b) => a[0] - b[0]) as [vec2, vec2]
  const [p3, p4] = [ps[2], ps[3]].sort((a, b) => b[0] - a[0]) as [vec2, vec2]

  return { p1, p2, p3, p4 }
}
export const fourPointsToBox = (r: {
  p1: vec2
  p2: vec2
  p3: vec2
  p4: vec2
}): Box => {
  const rect = sortBoxPoints(r)
  // const rect = r
  const center = vec2.fromValues(
    (rect.p1[0] + rect.p2[0] + rect.p3[0] + rect.p4[0]) * 0.25,
    (rect.p1[1] + rect.p2[1] + rect.p3[1] + rect.p4[1]) * 0.25,
  )
  const size = vec2.fromValues(
    vec2.distance(rect.p1, rect.p2),
    vec2.distance(rect.p3, rect.p2),
  )
  const beam = vec2.sub(vec2.create(), rect.p2, rect.p1)

  const angle = vec2.angle(beam, vec2.fromValues(1, 0))
  const translation = mat3.fromTranslation(mat3.create(), center)
  const translationInverse = mat3.invert(mat3.create(), translation)
  const rotation = mat3.fromRotation(
    mat3.create(),
    beam[1] >= 0 ? angle : -angle,
  )

  const modelMatrix = mat3.create()
  mat3.multiply(modelMatrix, translation, rotation)
  mat3.multiply(modelMatrix, modelMatrix, translationInverse)
  const box = new BoxCenterSize(center, size, modelMatrix)
  return box
}

export const fourPointsToBoxByOrder =
  (r: { p1: vec2; p2: vec2; p3: vec2; p4: vec2 }) =>
  (
    sort: (rect: { p1: vec2; p2: vec2; p3: vec2; p4: vec2 }) => {
      p1: vec2
      p2: vec2
      p3: vec2
      p4: vec2
    },
  ): Box => {
    const rect = sort(r)
    // const rect = r
    const center = vec2.fromValues(
      (rect.p1[0] + rect.p2[0] + rect.p3[0] + rect.p4[0]) * 0.25,
      (rect.p1[1] + rect.p2[1] + rect.p3[1] + rect.p4[1]) * 0.25,
    )
    const size = vec2.fromValues(
      vec2.distance(rect.p3, rect.p2),
      vec2.distance(rect.p1, rect.p2),
    )
    const beam = vec2.sub(vec2.create(), rect.p3, rect.p2)

    const angle = vec2.angle(beam, vec2.fromValues(1, 0))
    const translation = mat3.fromTranslation(mat3.create(), center)
    const translationInverse = mat3.invert(mat3.create(), translation)
    const rotation = mat3.fromRotation(
      mat3.create(),
      beam[1] >= 0 ? angle : -angle,
    )

    const modelMatrix = mat3.create()
    mat3.multiply(modelMatrix, translation, rotation)
    mat3.multiply(modelMatrix, modelMatrix, translationInverse)
    const box = new BoxCenterSize(center, size, modelMatrix)
    return box
  }

const toPoints = (rect: { R1: V2; R2: V2; R3: V2; R4: V2 }) => {
  return {
    p1: toVec2(rect.R1),
    p2: toVec2(rect.R2),
    p3: toVec2(rect.R3),
    p4: toVec2(rect.R4),
  }
}

const toRect = (
  points: [vec2, vec2, vec2, vec2],
): { R1: V2; R2: V2; R3: V2; R4: V2 } => ({
  R1: { X: points[0][0], Y: points[0][1] },
  R2: { X: points[1][0], Y: points[1][1] },
  R3: { X: points[2][0], Y: points[2][1] },
  R4: { X: points[3][0], Y: points[3][1] },
})

export const boxAndModelMatrixToPoints = (
  box: Box,
  modelMatrix: mat3,
): [vec2, vec2, vec2, vec2] => {
  const points = boxPoints(box).map(vec2ApplyMat3(modelMatrix))
  return points as [vec2, vec2, vec2, vec2]
}

export const vec2ApplyInverMat3 = (m: mat3) => (v: vec2) =>
  vec2.transformMat3(vec2.create(), v, mat3.invert(mat3.create(), m))
export const vec2ApplyMat3 = (m: mat3) => (v: vec2) =>
  vec2.transformMat3(vec2.create(), v, m)

export const roiToEntity = (
  roi: ImageRoi,
  meta: ImageMeta,
  sex: Sex,
): Entity2d => {
  return match(roi)
    .with(
      P.union({ Kind: "left-femur-roi" }, { Kind: "right-femur-roi" }),
      (r) => leftAndRightFemurRoiToEntity(r, meta),
    )
    .with({ Kind: "orthostatic-spine-roi" }, (r) =>
      orthostaticSpineRoiToEntity(r, meta),
    )
    .with({ Kind: "forearm-roi" }, (r) => forearmRoiToEntity(r, meta))
    .with({ Kind: "orthopedic-knee-roi" }, (r) =>
      orthopedicKneeRoiToEntity(r, meta),
    )
    .with({ Kind: "orthopedic-hip-roi" }, (r) =>
      orthopedicHipRoiToEntity(r, meta),
    )
    .with({ Kind: "hand-roi" }, (r) => handRoiToEntity(r, meta))
    .with({ Kind: "full-body-roi" }, (r) => fullBodyRoiToEntity(r, meta, sex))
    .with({ Kind: "lateral-spine-roi" }, (r) =>
      lateralSpineRoiToEntity(r, meta),
    )
    .with({ Kind: "water-model-roi" }, (r) => waterModelRoiToEntity(r, meta))
    .otherwise(() => defaultEntity)
}

// .with({ Kind: "atypical-femur-roi" }, (r) => {})
// .with({ Kind: "base-roi" }, (r) => {})
// .with({ Kind: "biFemur-roi" }, (r) => {})
// .with({ Kind: "forearm-roi" }, (r) => {})
// .with({ Kind: "full-body-roi" }, (r) => {})
// .with({ Kind: "hand-roi" }, (r) => {})

// .with({ Kind: "kid-roi" }, (r) => {})
// .with({ Kind: "lateral-spine-roi" }, (r) => {})
// .with({ Kind: "orthopedic-hip-roi" }, (r) => {})
// .with({ Kind: "orthopedic-knee-roi" }, (r) => {})
// .with({ Kind: "orthostatic-spine-roi" }, (r) => {})
// .with({ Kind: "right-femur-roi" }, (r) => {})
// .with({ Kind: "small-animal-roi" }, (r) => {})
// .exhaustive()
export const entityToRoi = (entity: EntityRoi, meta: ImageMeta): ImageRoi => {
  return match(entity)
    .with({ base: { name: EntityName.roiLeftFemur } }, (e) => {
      return EntityToLeftFemurRoi(e, meta, "left-femur-roi")
    })
    .with({ base: { name: EntityName.roiRightFemur } }, (e) => {
      return EntityToLeftFemurRoi(e, meta, "right-femur-roi")
    })
    .with({ base: { name: EntityName.roiForearm } }, (e) => {
      return EntityToForearmRoi(e, meta, "forearm-roi")
    })
    .with({ base: { name: EntityName.roiOrthopedicHip } }, (e) => {
      return EntityToOrthopedicHipRoi(e, meta, "orthopedic-hip-roi")
    })
    .with({ base: { name: EntityName.roiOrthopedicKnee } }, (e) => {
      return EntityToOrthopedicKneeRoi(e, meta, "orthopedic-knee-roi")
    })
    .with({ base: { name: EntityName.roiHand } }, (e) => {
      return EntityToHandRoi(e, meta, "hand-roi")
    })
    .with({ base: { name: EntityName.roiOrthostatic } }, (e) => {
      return EntityToOrthostaticSpineRoi(e, meta, "orthostatic-spine-roi")
    })
    .with({ base: { name: EntityName.RoiFullBody } }, (e) => {
      return EntityToFullBodyRoi(e, meta, "full-body-roi")
    })
    .with({ base: { name: EntityName.roiLateralSpine } }, (e) => {
      return EntityToLateralSpineRoi(e, meta, "lateral-spine-roi")
    })
    .with({ base: { name: EntityName.roiWaterModel } }, (e) => {
      return EntityToWaterModelRoi(e, meta, "water-model-roi")
    })

    .exhaustive()
}
// export const entityToRoi=(entity:)

export const imageCoordToWorld = (i: vec2, meta: ImageMeta): vec2 => {
  const relative = vec3.divide(
    vec3.create(),
    vec3.fromValues(i[0], 0.5, i[1]),
    meta.shape,
  )
  vec3.sub(relative, relative, vec3.fromValues(0.5, 0.5, 0.5))
  const result = vec3.transformMat4(vec3.create(), relative, meta.affine)
  return world3ToWorld2(result)
}
export const worldToImageCoord = (w: vec2, meta: ImageMeta) => {
  const relative = vec3.transformMat4(
    vec3.create(),
    world2ToWorld3(w),
    mat4.invert(mat4.create(), meta.affine),
  )
  const i = vec3.mul(
    vec3.create(),
    vec3.add(vec3.create(), relative, vec3.fromValues(0.5, 0.5, 0.5)),
    meta.shape,
  )
  return vec2.fromValues(i[0], i[2])
}

export const fullBodyRoiToEntity = (
  r: FullBodyRoi,
  meta: ImageMeta,
  sex: Sex,
): RoiFullBody => {
  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)
  const base: RoiFullBodyBase = {
    name: EntityName.RoiFullBody,
    head: r.Head as Tuple5<number>,
    upLeftLimb: r.UpLeftLimb as Tuple2<number>,
    leftForearm: r.LeftForearm as Tuple2<number>,
    upRightLimb: r.UpRightLimb as Tuple2<number>,
    rightForearm: r.RightForearm as Tuple2<number>,
    leftSpine: r.LeftSpine as Tuple2<number>,
    rightSpine: r.RightSpine as Tuple2<number>,
    leftFemur: r.LeftFemur as Tuple2<number>,
    rightFemur: r.RightFemur as Tuple2<number>,
    upperFemur: r.UpperFemur as Tuple5<number>,
    leftThigh: r.LeftThigh as Tuple3<number>,
    rightThigh: r.RightThigh as Tuple3<number>,
    middleThigh: r.MiddleThigh as Tuple2<number>,
    morphology: r.Morphology as Tuple4<number>,
    vertices: r.Vertices.map((p) => toWorld2(p)) as Tuple23<vec2>,
    sex,
  }

  return new RoiFullBody(base, r.RoiId)
}

export const lateralSpineRoiToEntity = (
  r: LateralSpineRoi,
  meta: ImageMeta,
) => {
  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)

  const rect1 = getPointsFromRectArray(r.B1!, meta)
  const rect2 = getPointsFromRectArray(r.B2!, meta)
  const rect3 = getPointsFromRectArray(r.B3!, meta)
  const rect4 = getPointsFromRectArray(r.B4!, meta)
  const box1 = fourPointsToBox(rect1)
  const box2 = fourPointsToBox(rect2)
  const box3 = fourPointsToBox(rect3)
  const box4 = fourPointsToBox(rect4)

  const base: RoiLateralSpineBase = {
    name: EntityName.roiLateralSpine,
    boxes: [box1, box2, box3, box4],
  }

  return new RoiLateralSpine(base, r.RoiId)
}
export const leftAndRightFemurRoiToEntity = (
  r: LeftFemurRoi | RightFemurRoi,
  meta: ImageMeta,
) => {
  const points = toPoints(r.EditableFemoralNeck)
  const x = (points: { p1: vec2; p2: vec2; p3: vec2; p4: vec2 }) => ({
    p1: imageCoordToWorld(points.p1, meta),
    p2: imageCoordToWorld(points.p2, meta),
    p3: imageCoordToWorld(points.p3, meta),
    p4: imageCoordToWorld(points.p4, meta),
  })
  const box = fourPointsToBox(x(points))

  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)
  const base = {
    editableNeckHead: {
      editableFemoralHeadCircle: {
        position: toWorld2(r.EditableFemoralHeadCircle.Center),

        radius: Math.abs(
          r.EditableFemoralHeadCircle.Radius * meta.pixelSize[2],
        ),
      },

      editableFemoralNeck: { box },
      modelMatrix: mat3.create(),
      editableFemoralNeckCentralLine: {
        point1: toWorld2(r.EditableFemoralNeckCentralLine.L1),

        point2: toWorld2(r.EditableFemoralNeckCentralLine.L2),
      },
    },

    editableFemoralShaftCentralLine: {
      point1: toWorld2(r.EditableFemoralShaftCentralLine.L1),
      point2: toWorld2(r.EditableFemoralShaftCentralLine.L2),
    },

    upTriangle: {
      point1: toWorld2(r.UpTriangle.T1),
      point2: toWorld2(r.UpTriangle.T2),
      point3: toWorld2(r.UpTriangle.T3),
      point4: toWorld2(r.UpTriangle.T4),
    },
    downTriangle: {
      point1: toWorld2(r.DownTriangle.T1),
      point2: toWorld2(r.DownTriangle.T2),
      point3: toWorld2(r.DownTriangle.T3),
    },
    middleSquare: {
      point1: toWorld2(r.MiddleSquare.R1),
      point2: toWorld2(r.MiddleSquare.R2),
      point3: toWorld2(r.MiddleSquare.R3),
      point4: toWorld2(r.MiddleSquare.R4),
    },

    shownFemoralNeckCentralLine: {
      point1: toWorld2(r.ShownFemoralNeckCentralLine.L1),
      point2: toWorld2(r.ShownFemoralNeckCentralLine.L2),
    },
    shownFemoralNeckNarrowLine: {
      point1: toWorld2(r.ShownFemoralNeckNarrowLine.L1),
      point2: toWorld2(r.ShownFemoralNeckNarrowLine.L2),
    },
    shownFemoralNeckNarrowWholeLine: {
      point1: toWorld2(r.ShownFemoralNeckNarrowWholeLine.L1),
      point2: toWorld2(r.ShownFemoralNeckNarrowWholeLine.L2),
    },
  }
  return r.Kind === "left-femur-roi"
    ? new RoiLeftFemur({ ...base, name: EntityName.roiLeftFemur }, r.RoiId)
    : new RoiRightFemur({ ...base, name: EntityName.roiRightFemur }, r.RoiId)
}
// 正位脊柱
export const orthostaticSpineRoiToEntity = (
  r: OrthostaticSpineRoi,
  meta: ImageMeta,
) => {
  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)

  const base: RoiOrthostaticBase = {
    name: EntityName.roiOrthostatic,
    spines: r.SpineLines.map((curr) => ({
      point1: toWorld2(curr.L1),
      point2: toWorld2(curr.L2),
    })),
  }

  return new RoiOrthostatic(base, r.RoiId)
}

// 水膜脊柱
export const waterModelRoiToEntity = (r: WaterModelRoi, meta: ImageMeta) => {
  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)

  const base: RoiWaterModelBase = {
    name: EntityName.roiWaterModel,
    spines: r.SpineLines.map((curr) => ({
      point1: toWorld2(curr.L1),
      point2: toWorld2(curr.L2),
    })),
    spineHeight: r.SpineHeight,
    boneDensity: r.BoneDensity,
  }

  return new RoiWaterMdodel(base, r.RoiId)
}

// 前臂
export const forearmRoiToEntity = (r: ForearmRoi, meta: ImageMeta) => {
  const rectPointToWorld = (points: {
    p1: vec2
    p2: vec2
    p3: vec2
    p4: vec2
  }) => ({
    p1: imageCoordToWorld(points.p1, meta),
    p2: imageCoordToWorld(points.p2, meta),
    p3: imageCoordToWorld(points.p3, meta),
    p4: imageCoordToWorld(points.p4, meta),
  })
  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)
  const udBox = fourPointsToBoxByOrder(rectPointToWorld(toPoints(r.Ud)))(
    sortForearm2([toWorld2(r.TopLine.L1), toWorld2(r.TopLine.L2)]),
  )

  const rectBox = fourPointsToBoxByOrder(rectPointToWorld(toPoints(r.Rect33)))(
    sortForearm2([toWorld2(r.TopLine.L1), toWorld2(r.TopLine.L2)]),
  )

  const base: RoiForearmBase = {
    name: EntityName.roiForearm,
    topLine: {
      point1: toWorld2(r.TopLine.L1),
      point2: toWorld2(r.TopLine.L2),
    },
    ud: udBox,
    udDividingLine: {
      point1: toWorld2(r.UdDividingLine.L1),
      point2: toWorld2(r.UdDividingLine.L2),
    },
    rect33: rectBox,
    rect33DividingLine: {
      point1: toWorld2(r.Rect33DividingLine.L1),
      point2: toWorld2(r.Rect33DividingLine.L2),
    },
    LOR: r.LOR,
  }
  return new RoiForearm(base, r.RoiId)
}
// 矫形膝
export const orthopedicKneeRoiToEntity = (
  r: OrthopedicKneeRoi,
  meta: ImageMeta,
) => {
  const rectObj = {
    p1: imageCoordToWorld(toVec2(r.Rect[0]!), meta),
    p2: imageCoordToWorld(toVec2(r.Rect[1]!), meta),
    p3: imageCoordToWorld(toVec2(r.Rect[2]!), meta),
    p4: imageCoordToWorld(toVec2(r.Rect[3]!), meta),
  }
  const box = fourPointsToBox(rectObj)
  const base: RoiOrthopedicKneeBase = {
    name: EntityName.roiOrthopedicKnee,
    box,
  }

  return new RoiOrthopedicKnee(base, r.RoiId)
}

const getPointsFromRectArray = (arr: V2[], meta: ImageMeta) => {
  return {
    p1: imageCoordToWorld(toVec2(arr[0]!), meta),
    p2: imageCoordToWorld(toVec2(arr[1]!), meta),
    p3: imageCoordToWorld(toVec2(arr[2]!), meta),
    p4: imageCoordToWorld(toVec2(arr[3]!), meta),
  }
}
// 矫形髋
export const orthopedicHipRoiToEntity = (
  r: OrthopedicHipRoi,
  meta: ImageMeta,
) => {
  const rect1 = getPointsFromRectArray(r.A1!, meta)
  const rect2 = getPointsFromRectArray(r.A2!, meta)
  const rect3 = getPointsFromRectArray(r.A3!, meta)
  const rect4 = getPointsFromRectArray(r.A4!, meta)
  const rect5 = getPointsFromRectArray(r.A5!, meta)
  const rect6 = getPointsFromRectArray(r.A6!, meta)
  const rect7 = getPointsFromRectArray(r.A7!, meta)
  const box1 = fourPointsToBox(rect1)
  const box2 = fourPointsToBox(rect2)
  const box3 = fourPointsToBox(rect3)
  const box4 = fourPointsToBox(rect4)
  const box5 = fourPointsToBox(rect5)
  const box6 = fourPointsToBox(rect6)
  const box7 = fourPointsToBox(rect7)

  const base: RoiOrthopedicHipBase = {
    name: EntityName.roiOrthopedicHip,
    boxes: [box1, box2, box3, box4, box5, box6, box7],
    enhancedGruen: r.EnhancedGruen.map(toVec2),
  }

  return new RoiOrthopedicHip(base, r.RoiId)
}

export const handRoiToEntity = (r: HandRoi, meta: ImageMeta) => {
  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)
  const base: RoiHandBase = {
    name: EntityName.roiHand,
    points: r.All.map((i) => toWorld2(i)),
  }
  return new RoiHand(base, r.RoiId)
}

const sortFemurNeck = (
  neck: { R1: V2; R2: V2; R3: V2; R4: V2 },
  centralLine: { L1: V2; L2: V2 },
  leftOrRight: 1 | 2,
): { R1: V2; R2: V2; R3: V2; R4: V2 } => {
  const ps = [
    toVec2(neck.R1),
    toVec2(neck.R2),
    toVec2(neck.R3),
    toVec2(neck.R4),
  ] as [vec2, vec2, vec2, vec2]
  const l: [vec2, vec2] = [toVec2(centralLine.L1), toVec2(centralLine.L2)]
  const directionL = vec2.sub(vec2.create(), l[1], l[0])

  const o = orientation(ps[0], ps[1], ps[2])

  const c: [vec2, vec2, vec2, vec2] =
    o === leftOrRight
      ? ps
      : [toVec2(neck.R4), toVec2(neck.R3), toVec2(neck.R2), toVec2(neck.R1)]

  const pointsToLine = (points: vec2[]): [vec2, vec2][] => {
    return points.length === 2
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
    const re = Math.abs(angle) < 0.001
    index = re ? i : index
  })

  const result = match(index)
    .with(0, () => [c[0], c[1], c[2], c[3]])
    .with(1, () => [c[1], c[2], c[3], c[0]])
    .with(2, () => [c[2], c[3], c[0], c[1]])
    .with(3, () => [c[3], c[0], c[1], c[2]])
    .otherwise(() => [c[0], c[1], c[2], c[3]])

  return toRect(result as [vec2, vec2, vec2, vec2])
}

export const sortForearm =
  (topLine: { L1: V2; L2: V2 }) =>
  (rect: {
    R1: V2
    R2: V2
    R3: V2
    R4: V2
  }): { R1: V2; R2: V2; R3: V2; R4: V2 } => {
    const ps = [
      toVec2(rect.R1),
      toVec2(rect.R2),
      toVec2(rect.R3),
      toVec2(rect.R4),
    ] as [vec2, vec2, vec2, vec2]
    const l: [vec2, vec2] = [toVec2(topLine.L1), toVec2(topLine.L2)]

    const result = sortForearmVec2(l)(ps)

    return toRect(result as [vec2, vec2, vec2, vec2])
  }

export const EntityToLeftFemurRoi = (
  entity: RoiLeftFemur | RoiRightFemur,
  meta: ImageMeta,
  Kind: "left-femur-roi" | "right-femur-roi",
): LeftFemurRoi | RightFemurRoi => {
  // const Kind = "left-femur-roi"
  const RoiId = entity.id
  const neckPoints = boxAndModelMatrixToPoints(
    entity.base.editableNeckHead.editableFemoralNeck.box,
    entity.base.editableNeckHead.modelMatrix,
  )
    .map(vec2ApplyMat3(entity.modelMatrix))
    .map((p) => worldToImageCoord(p, meta)) as [vec2, vec2, vec2, vec2]

  const EditableFemoralNeckCentralLine = toLine(
    entity.base.editableNeckHead.editableFemoralNeckCentralLine,
  )((p) =>
    worldToImageCoord(
      vec2ApplyMat3(entity.modelMatrix)(
        vec2ApplyMat3(entity.base.editableNeckHead.modelMatrix)(p),
      ),
      meta,
    ),
  )
  const neck = toRect(neckPoints)
  const EditableFemoralNeck = sortFemurNeck(
    neck,
    EditableFemoralNeckCentralLine,
    Kind === "left-femur-roi" ? 2 : 1,
  )

  // const EditableFemoralNeck = neck
  const EditableFemoralShaftCentralLine = toLine(
    entity.base.editableFemoralShaftCentralLine,
  )((p) => worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta))

  const ShownFemoralNeckCentralLine = toLine(
    entity.base.shownFemoralNeckCentralLine,
  )((p) => worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta))

  const UpTriangle = toTriangle4(entity.base.upTriangle)((p) =>
    worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta),
  )
  const DownTriangle = toTriangle(entity.base.downTriangle)((p) =>
    worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta),
  )
  const MiddleSquare = toRect4(entity.base.middleSquare)((p) =>
    worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta),
  )
  const EditableFemoralHeadCircle = toCircle(
    entity.base.editableNeckHead.editableFemoralHeadCircle,
    meta,
  )((p) =>
    worldToImageCoord(
      vec2ApplyMat3(entity.modelMatrix)(
        vec2ApplyMat3(entity.base.editableNeckHead.modelMatrix)(p),
      ),
      meta,
    ),
  )
  const ShownFemoralNeckNarrowLine = toLine(
    entity.base.shownFemoralNeckNarrowLine,
  )((p) => worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta))
  const ShownFemoralNeckNarrowWholeLine = toLine(
    entity.base.shownFemoralNeckNarrowWholeLine,
  )((p) => worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta))
  return {
    Kind,
    RoiId,
    EditableFemoralNeck,
    EditableFemoralNeckCentralLine,
    EditableFemoralHeadCircle,
    ShownFemoralNeckCentralLine,
    UpTriangle,
    DownTriangle,
    MiddleSquare,
    EditableFemoralShaftCentralLine,
    ShownFemoralNeckNarrowLine,
    ShownFemoralNeckNarrowWholeLine,
  }
}

export const EntityToForearmRoi = (
  entity: RoiForearm,
  meta: ImageMeta,
  Kind: "forearm-roi",
): ForearmRoi => {
  const TopLine = toLine(entity.base.topLine)((p) =>
    worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta),
  )

  const UdRect = toRect(
    boxAndModelMatrixToPoints(entity.base.ud, entity.modelMatrix)
      // .map(vec2ApplyMat3(entity.modelMatrix))
      .map((p) => worldToImageCoord(p, meta)) as [vec2, vec2, vec2, vec2],
  )
  const Ud = sortForearm(TopLine)(UdRect)

  const UdDividingLine = toLine(entity.base.udDividingLine)((p) =>
    worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta),
  )

  const Rect33Rect = toRect(
    boxAndModelMatrixToPoints(entity.base.rect33, entity.modelMatrix).map((p) =>
      worldToImageCoord(p, meta),
    ) as [vec2, vec2, vec2, vec2],
  )
  const Rect33 = sortForearm(TopLine)(Rect33Rect)

  const Rect33DividingLine = toLine(entity.base.rect33DividingLine)((p) =>
    worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta),
  )
  const LOR = entity.base.LOR
  return {
    Kind,
    RoiId: entity.id,
    TopLine,
    Ud,
    UdDividingLine,
    Rect33,
    Rect33DividingLine,
    LOR,
  }
}

export const EntityToOrthostaticSpineRoi = (
  entity: RoiOrthostatic,
  meta: ImageMeta,
  Kind: "orthostatic-spine-roi",
): OrthostaticSpineRoi => {
  const RoiId = entity.id

  const SpineLines = entity?.base.spines.map((item) => {
    return toLine(item)((p) =>
      worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta),
    )
  })

  return { Kind, RoiId, SpineLines }
}
export const EntityToWaterModelRoi = (
  entity: RoiWaterMdodel,
  meta: ImageMeta,
  Kind: "water-model-roi",
): WaterModelRoi => {
  const RoiId = entity.id

  const SpineLines = entity?.base.spines.map((item) => {
    return toLine(item)((p) =>
      worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(p), meta),
    )
  })
  const SpineHeight = entity.base.spineHeight
  const BoneDensity = entity.base.boneDensity
  return { Kind, RoiId, SpineLines, SpineHeight, BoneDensity }
}
export const EntityToOrthopedicHipRoi = (
  entity: RoiOrthopedicHip,
  meta: ImageMeta,
  Kind: "orthopedic-hip-roi",
): OrthopedicHipRoi => {
  const RoiId = entity.id
  const res = entity.base.boxes
    .map((item) => {
      return toRect(
        boxAndModelMatrixToPoints(item, entity.modelMatrix)
          // .map(vec2ApplyMat3(entity.modelMatrix))
          .map((p) => worldToImageCoord(p, meta)) as [vec2, vec2, vec2, vec2],
      )
    })
    .reduce(
      (
        prev: {
          [key: string]: V2[]
        },
        curr,
        index,
      ) => {
        prev["A" + (index + 1)] = Object.values(curr)
        return prev
      },
      {},
    ) as {
    A1: V2[]
    A2: V2[]
    A3: V2[]
    A4: V2[]
    A5: V2[]
    A6: V2[]
    A7: V2[]
  }
  const EnhancedGruen = entity.base.enhancedGruen.map(toV2)
  return {
    Kind,
    RoiId,
    ...res,
    EnhancedGruen,
  }
}

export const EntityToOrthopedicKneeRoi = (
  entity: RoiOrthopedicKnee,
  meta: ImageMeta,
  Kind: "orthopedic-knee-roi",
): OrthopedicKneeRoi => {
  const RoiId = entity.id

  const Rect = boxAndModelMatrixToPoints(
    entity.base.box,
    // entity.base.box.modelMatrix,
    entity.modelMatrix,
  )
    // .map(vec2ApplyMat3(entity.modelMatrix))
    .map((p) => worldToImageCoord(p, meta))
    .map(toV2)

  return {
    Kind,
    Rect,
    RoiId,
  }
}

export const EntityToHandRoi = (
  entity: RoiHand,
  meta: ImageMeta,
  Kind: "hand-roi",
): HandRoi => {
  const RoiId = entity.id

  return {
    Kind,
    RoiId,
    All: entity.base.points.map((item) => {
      return toV2(
        worldToImageCoord(vec2ApplyMat3(entity.modelMatrix)(item), meta),
      )
    }),
  }
}

export const EntityToFullBodyRoi = (
  entity: RoiFullBody,
  meta: ImageMeta,
  Kind: "full-body-roi",
): FullBodyRoi => {
  const RoiId = entity.id

  const Head = entity.base.head
  const UpLeftLimb = entity.base.upLeftLimb
  const LeftForearm = entity.base.leftForearm
  const UpRightLimb = entity.base.upRightLimb
  const RightForearm = entity.base.rightForearm
  const LeftSpine = entity.base.leftSpine
  const RightSpine = entity.base.rightSpine
  const LeftFemur = entity.base.leftFemur
  const RightFemur = entity.base.rightFemur
  const UpperFemur = entity.base.upperFemur
  const LeftThigh = entity.base.leftThigh
  const RightThigh = entity.base.rightThigh
  const MiddleThigh = entity.base.middleThigh
  const Morphology = entity.base.morphology
  const m = entity.toMorphogy()
  const ms = entity.base.sex === "Male" ? m.male : m.female
  const vs = entity.base.vertices.slice()
  vs.splice(19, 4, ...ms)
  const Vertices = vs.map((p) =>
    toV2(worldToImageCoord(vec2ApplyInverMat3(entity.modelMatrix)(p), meta)),
  )

  return {
    Kind,
    RoiId,
    Vertices,
    Head,
    UpLeftLimb,
    LeftForearm,
    UpRightLimb,
    RightForearm,
    LeftSpine,
    RightSpine,
    LeftFemur,
    RightFemur,
    UpperFemur,
    LeftThigh,
    RightThigh,
    MiddleThigh,
    Morphology,
  }
}

export const EntityToLateralSpineRoi = (
  entity: RoiLateralSpine,
  meta: ImageMeta,
  Kind: "lateral-spine-roi",
): LateralSpineRoi => {
  const RoiId = entity.id
  const res = entity.base.boxes
    .map((item) => {
      return toRect(
        boxAndModelMatrixToPoints(item, entity.modelMatrix).map((p) =>
          worldToImageCoord(p, meta),
        ) as [vec2, vec2, vec2, vec2],
      )
    })
    .reduce(
      (
        prev: {
          [key: string]: V2[]
        },
        curr,
        index,
      ) => {
        prev["B" + (index + 1)] = Object.values(curr)
        return prev
      },
      {},
    ) as {
    B1: V2[]
    B2: V2[]
    B3: V2[]
    B4: V2[]
  }
  return {
    Kind,
    RoiId,
    ...res,
  }
}

const toCircle =
  (e: { position: vec2; radius: number }, meta: ImageMeta) =>
  (f: (p: vec2) => vec2) => ({
    Center: toV2(f(e.position)),
    Radius: e.radius / meta.pixelSize[0],
  })
const toLine =
  (l: { point1: vec2; point2: vec2 }) => (f: (p: vec2) => vec2) => ({
    L1: toV2(f(l.point1)),
    L2: toV2(f(l.point2)),
  })
const toTriangle4 =
  (l: { point1: vec2; point2: vec2; point3: vec2; point4: vec2 }) =>
  (f: (p: vec2) => vec2) => ({
    T1: toV2(f(l.point1)),
    T2: toV2(f(l.point2)),
    T3: toV2(f(l.point3)),
    T4: toV2(f(l.point4)),
  })
const toTriangle =
  (l: { point1: vec2; point2: vec2; point3: vec2 }) =>
  (f: (p: vec2) => vec2) => ({
    T1: toV2(f(l.point1)),
    T2: toV2(f(l.point2)),
    T3: toV2(f(l.point3)),
  })
const toRect4 =
  (l: { point1: vec2; point2: vec2; point3: vec2; point4: vec2 }) =>
  (f: (p: vec2) => vec2) => ({
    R1: toV2(f(l.point1)),
    R2: toV2(f(l.point2)),
    R3: toV2(f(l.point3)),
    R4: toV2(f(l.point4)),
  })

// box的左上角
export const boxPoint1Limit = (box: Box, boxDelta: vec2) => {
  const points = boxPoints(box)
  let currPoint = vec2.add(
    vec2.create(),
    vec2ApplyInverMat3(box.modelMatrix)(points[0]),
    boxDelta,
  )
  const comparePointX = vec2ApplyInverMat3(box.modelMatrix)(points[1])
  const comparePointY = vec2ApplyInverMat3(box.modelMatrix)(points[3])
  if (currPoint[0] > comparePointX[0] - 5) {
    currPoint = vec2.fromValues(comparePointX[0] - 5, currPoint[1])
  }
  if (currPoint[1] > comparePointY[1] - 5) {
    currPoint = vec2.fromValues(currPoint[0], comparePointY[1] - 5)
  }
  return currPoint
}
// box的右上角
export const boxPoint2Limit = (box: Box, boxDelta: vec2) => {
  const points = boxPoints(box)
  let currPoint = vec2.add(
    vec2.create(),
    vec2ApplyInverMat3(box.modelMatrix)(points[1]),
    boxDelta,
  )
  const comparePointX = vec2ApplyInverMat3(box.modelMatrix)(points[0])
  const comparePointY = vec2ApplyInverMat3(box.modelMatrix)(points[2])
  if (currPoint[0] < comparePointX[0] + 5) {
    currPoint = vec2.fromValues(comparePointX[0] + 5, currPoint[1])
  }
  if (currPoint[1] > comparePointY[1] - 5) {
    currPoint = vec2.fromValues(currPoint[0], comparePointY[1] - 5)
  }
  return currPoint
}
// box的左下角
export const boxPoint3Limit = (box: Box, boxDelta: vec2) => {
  const points = boxPoints(box)
  let currPoint = vec2.add(
    vec2.create(),
    vec2ApplyInverMat3(box.modelMatrix)(points[2]),
    boxDelta,
  )
  const comparePointX = vec2ApplyInverMat3(box.modelMatrix)(points[3])
  const comparePointY = vec2ApplyInverMat3(box.modelMatrix)(points[1])
  if (currPoint[0] < comparePointX[0] + 5) {
    currPoint = vec2.fromValues(comparePointX[0] + 5, currPoint[1])
  }
  if (currPoint[1] < comparePointY[1] + 5) {
    currPoint = vec2.fromValues(currPoint[0], comparePointY[1] + 5)
  }
  return currPoint
}
// box的左下角
export const boxPoint4Limit = (box: Box, boxDelta: vec2) => {
  const points = boxPoints(box)
  let currPoint = vec2.add(
    vec2.create(),
    vec2ApplyInverMat3(box.modelMatrix)(points[3]),
    boxDelta,
  )
  const comparePointX = vec2ApplyInverMat3(box.modelMatrix)(points[2])
  const comparePointY = vec2ApplyInverMat3(box.modelMatrix)(points[0])
  if (currPoint[0] > comparePointX[0] - 5) {
    currPoint = vec2.fromValues(comparePointX[0] - 5, currPoint[1])
  }
  if (currPoint[1] < comparePointY[1] + 5) {
    currPoint = vec2.fromValues(currPoint[0], comparePointY[1] + 5)
  }
  return currPoint
}
