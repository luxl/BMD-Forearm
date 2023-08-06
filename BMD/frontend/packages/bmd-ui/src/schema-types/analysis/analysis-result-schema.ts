import { z } from "zod"

const _BaseResult = z.object({
  analysisId: z.string().uuid(),
})

export const AnalysisResultKindSchema = z.enum([
  "base-result",
  "left-femur-result",
  "atypical-femur-result",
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

export const AnalysisResultSchema = BaseResultSchema.or(
  LeftFemurResultSchema,
).or(AtypicalFemurResultSchema)

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>
