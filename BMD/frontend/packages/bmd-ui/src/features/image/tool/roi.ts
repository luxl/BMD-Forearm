import {
  ForearmRoi,
  HandRoi,
  ImageRoi,
  LeftFemurRoi,
  OrthopedicHipRoi,
  OrthopedicKneeRoi,
  OrthostaticSpineRoi,
} from "@schema/analysis/analysis-roi-schema"
import { match } from "ts-pattern"
import { mat3, vec2, vec3 } from "gl-matrix"
import { RoiLeftFemur } from "./roi-left-femur"
import {
  Entity2d,
  EntityName,
  RoiForearmBase,
  RoiHandBase,
  RoiLeftFemurBase,
  RoiOrthopedicHipBase,
  RoiOrthopedicKneeBase,
  RoiOrthostaticBase,
} from "./entity2d"
import { Box, BoxCenterSize, boxPoints } from "../geometry2d/box"
import { Measureline } from "./measureline"
import { ImageMeta } from "../base"
import { RoiOrthostatic } from "@features/image/tool/roi-orthostatic-spine.ts"
import { RoiForearm } from "@features/image/tool/roi-forearm.ts"
import { RoiOrthopedicKnee } from "@features/image/tool/roi-orthopedic-knee.ts"
import { RoiHand } from "@features/image/tool/roi-hand.ts"

type V2 = { X: number; Y: number }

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
export const fourPointsToBoxAndMatrix = (rect: {
  p1: vec2
  p2: vec2
  p3: vec2
  p4: vec2
}): Box => {
  console.log(rect)
  const center = vec2.fromValues(
    (rect.p1[0] + rect.p2[0] + rect.p3[0] + rect.p4[0]) * 0.25,
    (rect.p1[1] + rect.p2[1] + rect.p3[1] + rect.p4[1]) * 0.25,
  )
  const size = vec2.fromValues(
    vec2.distance(rect.p2, rect.p3),
    vec2.distance(rect.p1, rect.p2),
  )
  const beam = vec2.sub(vec2.create(), rect.p2, rect.p1)

  const angle = vec2.angle(beam, vec2.fromValues(0, 1))

  const translation = mat3.fromTranslation(mat3.create(), center)
  const translationInverse = mat3.invert(mat3.create(), translation)
  const rotation = mat3.fromRotation(mat3.create(), angle)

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

export const boxAndModelMatrixToPoints = (
  box: Box,
  modelMatrix: mat3,
): [vec2, vec2, vec2, vec2] => {
  const points = boxPoints(box).map(vec2ApplyInverMat3(modelMatrix))
  return points as [vec2, vec2, vec2, vec2]
}

export const vec2ApplyInverMat3 = (m: mat3) => (v: vec2) =>
  vec2.transformMat3(vec2.create(), v, mat3.invert(mat3.create(), m))
export const vec2ApplyMat3 = (m: mat3) => (v: vec2) =>
  vec2.transformMat3(vec2.create(), v, m)

export const roiToEntity = (roi: ImageRoi, meta: ImageMeta): Entity2d => {
  return (
    match(roi)
      .with({ Kind: "left-femur-roi" }, (r) => leftFemurRoiToEntity(r, meta))
      .with({ Kind: "orthostatic-spine-roi" }, (r) =>
        orthostaticSpineRoiToEntity(r, meta),
      )
      .with({ Kind: "forearm-roi" }, (r) => forearmRoiToEntity(r, meta))
      .with({ Kind: "orthopedic-knee-roi" }, (r) =>
        orthopedicKneeRoiToEntity(r, meta),
      )
      // .with({ Kind: "orthopedic-hip-roi" }, (r) =>
      //   orthopedicHipRoiToEntity(r, meta),
      // )
      .with({ Kind: "hand-roi" }, (r) => handRoiToEntity(r, meta))

      .otherwise(() => defaultEntity)
  )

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
}

export const imageCoordToWorld = (i: vec2, meta: ImageMeta) => {
  const relative = vec3.divide(
    vec3.create(),
    vec3.fromValues(i[0], 0.5, i[1]),
    meta.shape,
  )
  vec3.sub(relative, relative, vec3.fromValues(0.5, 0.5, 0.5))
  const result = vec3.transformMat4(vec3.create(), relative, meta.affine)
  return world3ToWorld2(result)
}
export const leftFemurRoiToEntity = (r: LeftFemurRoi, meta: ImageMeta) => {
  const points = toPoints(r.EditableFemoralNeck)
  const x = (points: { p1: vec2; p2: vec2; p3: vec2; p4: vec2 }) => ({
    p1: imageCoordToWorld(points.p1, meta),
    p2: imageCoordToWorld(points.p2, meta),
    p3: imageCoordToWorld(points.p3, meta),
    p4: imageCoordToWorld(points.p4, meta),
  })
  const box = fourPointsToBoxAndMatrix(x(points))

  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)
  const base: RoiLeftFemurBase = {
    name: EntityName.roiLeftFemur,
    editableNeckHead: {
      editableFemoralHeadCircle: {
        position: toWorld2(r.EditableFemoralHeadCircle.Center),

        radius: r.EditableFemoralHeadCircle.Radius,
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

  return new RoiLeftFemur(base, r.RoiId)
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
      modelMatrix: mat3.create(),
    })),
  }

  return new RoiOrthostatic(base, r.RoiId)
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
  const udBox = fourPointsToBoxAndMatrix(rectPointToWorld(toPoints(r.Ud)))
  const rectBox = fourPointsToBoxAndMatrix(rectPointToWorld(toPoints(r.Rect33)))
  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)
  const base: RoiForearmBase = {
    name: EntityName.forearm,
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
  const box = fourPointsToBoxAndMatrix(rectObj)
  const base: RoiOrthopedicKneeBase = {
    name: EntityName.orthopedicKnee,
    box,
  }

  return new RoiOrthopedicKnee(base, r.RoiId)
}
// 矫形髋
export const orthopedicHipRoiToEntity = (
  r: OrthopedicHipRoi,
  meta: ImageMeta,
) => {
  // // const rectObj = {
  // //   p1: imageCoordToWorld(toVec2(r.Rect[0]!), meta),
  // //   p2: imageCoordToWorld(toVec2(r.Rect[1]!), meta),
  // //   p3: imageCoordToWorld(toVec2(r.Rect[2]!), meta),
  // //   p4: imageCoordToWorld(toVec2(r.Rect[3]!), meta),
  // // }
  // // const box = fourPointsToBoxAndMatrix(rectObj)
  // const base: RoiOrthopedicHipBase = {
  //   name: EntityName.orthopedicKnee,
  // }
  //
  // return new RoiOrthopedicKnee(base, r.RoiId)
}

export const handRoiToEntity = (r: HandRoi, meta: ImageMeta) => {
  const toWorld2 = (p: V2) => imageCoordToWorld(toVec2(p), meta)
  const base: RoiHandBase = {
    name: EntityName.hand,
    points: r.All.map((i) => toWorld2(i)),
  }
  return new RoiHand(base, r.RoiId)
}
