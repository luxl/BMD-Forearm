import { z } from "zod"

const _BaseResult = z.object({
  AnalysisId: z.string().uuid(),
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

export const AnalysisResultSchema = z.discriminatedUnion("Kind", [
  BaseResultSchema,
  LeftFemurResultSchema,
  AtypicalFemurResultSchema,
])

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>
