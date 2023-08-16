import { z } from "zod"

const _BaseResult = z.object({
  AnalysisId: z.string().uuid(),
})

export const AnalysisResultKindSchema = z.enum([
  "base-result",
  "left-femur-result",//左侧股骨
  "atypical-femur-result",//非典型股骨骨折
  "orthostatic-spine-result",//正位脊柱
  "right-femur-result",//右侧股骨
  "small-animal-result",//小动物
  "orthopedic-knee-result",//矫形膝
  "orthopedic-hip-result",//矫形髋
  "lateral-spine-result",//侧位脊柱
  "kid-result",//儿童
  "hand-result",//手臂
  "full-body-result",//全身
  "forearm-result",//前臂分析
  "biFemur-result",//双股骨
])

export const BaseResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["base-result"]),
  })
  .extend(_BaseResult.shape)

export const LeftFemurResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["left-femur-result"]),
  })
  .extend(_BaseResult.shape)

export const AtypicalFemurResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["atypical-femur-result"]),
  })
  .extend(_BaseResult.shape)

export const OrthostaticSpineResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["orthostatic-spine-result"]),
  })
  .extend(_BaseResult.shape)

export const RightFemurResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["right-femur-result"]),
  })
  .extend(_BaseResult.shape)

export const SmallAnimalResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["small-animal-result"]),
  })
  .extend(_BaseResult.shape)

export const OrthopedicKneeResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["orthopedic-knee-result"]),
  })
  .extend(_BaseResult.shape)

export const OrthopedicHipResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["orthopedic-hip-result"]),
  })
  .extend(_BaseResult.shape)

export const LateralSpineResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["lateral-spine-result"]),
  })
  .extend(_BaseResult.shape)

export const KidResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["kid-result"]),
  })
  .extend(_BaseResult.shape)

export const HandResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["hand-result"]),
  })
  .extend(_BaseResult.shape)

export const FullBodyResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["full-body-result"]),
  })
  .extend(_BaseResult.shape)

export const ForearmResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["forearm-result"]),
  })
  .extend(_BaseResult.shape)

export const BiFemurResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["biFemur-result"]),
  })
  .extend(_BaseResult.shape)

export const AnalysisResultSchema = z.discriminatedUnion("Kind", [
  BaseResultSchema,
  LeftFemurResultSchema,
  AtypicalFemurResultSchema,
  OrthostaticSpineResultSchema,
  RightFemurResultSchema,
  SmallAnimalResultSchema,
  OrthopedicKneeResultSchema,
  OrthopedicHipResultSchema,
  LateralSpineResultSchema,
  KidResultSchema,
  HandResultSchema,
  FullBodyResultSchema,
  ForearmResultSchema,
  BiFemurResultSchema,
])

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>
