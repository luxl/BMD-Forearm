import { z } from "zod"
import {
  BoneDensityValue,
  EvaluationValue,
} from "@schema/analysis/analysis-result-schema.ts"

export const RoiKindSchema = z.enum([
  "base-roi",
  "left-femur-roi", //左侧股骨
  "atypical-femur-roi", //非典型股骨
  "orthostatic-spine-roi", //正位脊柱
  "right-femur-roi", //右侧股骨
  "small-animal-roi", //小动物
  "orthopedic-knee-roi", //矫形膝
  "orthopedic-hip-roi", //矫形髋
  "lateral-spine-roi", //侧位脊柱
  "kid-roi", //儿童
  "hand-roi", //手臂
  "full-body-roi", //全身
  "forearm-roi", //前臂分析
  "biFemur-roi", //双股骨
  "water-model-roi", // 脊柱水模
])

export const ImageMaskSchema = z.object({
  MaskId: z.string().uuid(),
  Width: z.number(),
  Height: z.number(),
  Data: z.any(),
})
export type ImageMask = z.infer<typeof ImageMaskSchema>

const _RoiBase = z.object({
  RoiId: z.string().uuid(),
})

const Point = z.object({
  X: z.number(),
  Y: z.number(),
})

export const StraightLine = z.object({
  L1: Point,
  L2: Point,
})

const Rectangle = z.object({
  R1: Point,
  R2: Point,
  R3: Point,
  R4: Point,
})

const Triangle = z.object({
  T1: Point,
  T2: Point,
  T3: Point,
})

const Triangle4 = z.object({
  T1: Point,
  T2: Point,
  T3: Point,
  T4: Point,
})

const Circle = z.object({
  Center: Point,
  Radius: z.number(),
})

export const BaseRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["base-roi"]),
  })
  .extend(_RoiBase.shape)

export type BaseRoi = z.infer<typeof BaseRoiSchema>

export const LeftFemurRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["left-femur-roi"]),
    EditableFemoralNeck: Rectangle,
    EditableFemoralNeckCentralLine: StraightLine,
    EditableFemoralShaftCentralLine: StraightLine,
    ShownFemoralNeckCentralLine: StraightLine,
    UpTriangle: Triangle4,
    DownTriangle: Triangle,
    MiddleSquare: Rectangle,
    EditableFemoralHeadCircle: Circle,
    ShownFemoralNeckNarrowLine: StraightLine,
    ShownFemoralNeckNarrowWholeLine: StraightLine,
  })
  .extend(_RoiBase.shape)

export type LeftFemurRoi = z.infer<typeof LeftFemurRoiSchema>

export const AtypicalFemurRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["atypical-femur-roi"]),
  })
  .extend(_RoiBase.shape)

export const OrthostaticSpineRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["orthostatic-spine-roi"]),
    SpineLines: z.array(StraightLine),
  })
  .extend(_RoiBase.shape)
export type OrthostaticSpineRoi = z.infer<typeof OrthostaticSpineRoiSchema>

export const RightFemurRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["right-femur-roi"]),
    EditableFemoralNeck: Rectangle,
    EditableFemoralNeckCentralLine: StraightLine,
    EditableFemoralShaftCentralLine: StraightLine,
    ShownFemoralNeckCentralLine: StraightLine,
    UpTriangle: Triangle4,
    DownTriangle: Triangle,
    MiddleSquare: Rectangle,
    EditableFemoralHeadCircle: Circle,
    ShownFemoralNeckNarrowLine: StraightLine,
    ShownFemoralNeckNarrowWholeLine: StraightLine,
  })
  .extend(_RoiBase.shape)

export type RightFemurRoi = z.infer<typeof RightFemurRoiSchema>

export const SmallAnimalRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["small-animal-roi"]),
  })
  .extend(_RoiBase.shape)

export const OrthopedicKneeRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["orthopedic-knee-roi"]),
    Rect: z.array(Point),
  })
  .extend(_RoiBase.shape)
export type OrthopedicKneeRoi = z.infer<typeof OrthopedicKneeRoiSchema>

export const OrthopedicHipRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["orthopedic-hip-roi"]),
    A1: z.array(Point).nullable(),
    A2: z.array(Point).nullable(),
    A3: z.array(Point).nullable(),
    A4: z.array(Point).nullable(),
    A5: z.array(Point).nullable(),
    A6: z.array(Point).nullable(),
    A7: z.array(Point).nullable(),
    EnhancedGruen: z.array(Point),
  })
  .extend(_RoiBase.shape)

export type OrthopedicHipRoi = z.infer<typeof OrthopedicHipRoiSchema>

const WaterModelBoneDensityValue = z.object({
  BMD: z.number().or(z.nan()),
  BMC: z.number().or(z.nan()),
  Area: z.number().or(z.nan()),
})

export const WaterModelBoneDensity = z.object({
  L1: WaterModelBoneDensityValue,
  L2: WaterModelBoneDensityValue,
  L3: WaterModelBoneDensityValue,
  L4: WaterModelBoneDensityValue,
})

export const WaterModelRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["water-model-roi"]),
    SpineLines: z.array(StraightLine),
    SpineHeight: z.object({
      L1: z.number(),
      L2: z.number(),
      L3: z.number(),
      L4: z.number(),
    }),
    BoneDensity: WaterModelBoneDensity,
  })
  .extend(_RoiBase.shape)

export type WaterModelRoi = z.infer<typeof WaterModelRoiSchema>

export const LateralSpineRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["lateral-spine-roi"]),
    B1: z.array(Point),
    B2: z.array(Point),
    B3: z.array(Point),
    B4: z.array(Point),
  })
  .extend(_RoiBase.shape)

export type LateralSpineRoi = z.infer<typeof LateralSpineRoiSchema>

export const KidRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["kid-roi"]),
  })
  .extend(_RoiBase.shape)

export const HandRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["hand-roi"]),
    All: z.array(Point),
  })
  .extend(_RoiBase.shape)

export type HandRoi = z.infer<typeof HandRoiSchema>

export const FullBodyRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["full-body-roi"]),
    Vertices: z.array(Point),
    Head: z.array(z.number()),
    UpLeftLimb: z.array(z.number()),
    LeftForearm: z.array(z.number()),
    UpRightLimb: z.array(z.number()),
    RightForearm: z.array(z.number()),
    LeftSpine: z.array(z.number()),
    RightSpine: z.array(z.number()),
    LeftFemur: z.array(z.number()),
    RightFemur: z.array(z.number()),
    UpperFemur: z.array(z.number()),
    LeftThigh: z.array(z.number()),
    RightThigh: z.array(z.number()),
    MiddleThigh: z.array(z.number()),
    Morphology: z.array(z.number()),
  })
  .extend(_RoiBase.shape)

export type FullBodyRoi = z.infer<typeof FullBodyRoiSchema>
export const ForearmRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["forearm-roi"]),
    TopLine: StraightLine,
    Ud: Rectangle,
    UdDividingLine: StraightLine,
    Rect33: Rectangle,
    Rect33DividingLine: StraightLine,
    LOR: z.string(),
  })
  .extend(_RoiBase.shape)

export type ForearmRoi = z.infer<typeof ForearmRoiSchema>

export const BiFemurRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["biFemur-roi"]),
  })
  .extend(_RoiBase.shape)

export const ImageRoiSchema = z.discriminatedUnion("Kind", [
  BaseRoiSchema,
  LeftFemurRoiSchema,
  AtypicalFemurRoiSchema,
  OrthostaticSpineRoiSchema,
  RightFemurRoiSchema,
  SmallAnimalRoiSchema,
  OrthopedicKneeRoiSchema,
  OrthopedicHipRoiSchema,
  LateralSpineRoiSchema,
  KidRoiSchema,
  HandRoiSchema,
  FullBodyRoiSchema,
  ForearmRoiSchema,
  BiFemurRoiSchema,
  WaterModelRoiSchema,
])

export type ImageRoi = z.infer<typeof ImageRoiSchema>
