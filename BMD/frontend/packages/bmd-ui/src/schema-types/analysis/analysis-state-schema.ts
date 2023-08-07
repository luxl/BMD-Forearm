import { z } from "zod"
import { luxonDate } from "@schema/custom-schema"
import { AnalysisResultSchema } from "@schema/analysis/analysis-result-schema.ts"
import {
  BaseRoi,
  ImageMaskSchema,
  ImageRoi,
  ImageRoiSchema,
} from "@schema/analysis/analysis-roi-schema.ts"
import { A, O, pipe } from "@mobily/ts-belt"
import { match, P } from "ts-pattern"
import { None } from "@mobily/ts-belt/dist/types/Option"

export const AnalysisStateKindSchema = z.enum([
  "base-ays-state",
  "full-ays-fetching",
  "full-ays-busy",
  "full-ays-ok",
  "full-ays-fail",
  "roi-ays-fetching",
  "roi-ays-busy",
  "roi-ays-ok",
  "roi-ays-fail",
  "params-ays-fetching",
  "params-ays-busy",
  "params-ays-ok",
  "params-ays-fail",
])

export type AnalysisStateKind = z.infer<typeof AnalysisStateKindSchema>

const _BaseSchema = z.object({
  ScanId: z.string().uuid(),
  AnalysisId: z.string().uuid(),
  AnalysisDate: luxonDate,
})

export const BaseAysStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["base-ays-state"]),
  })
  .extend(_BaseSchema.shape)

export type BaseAysState = z.infer<typeof BaseAysStateSchema>

export const FullAysFetchingStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["full-ays-fetching"]),
  })
  .extend(_BaseSchema.shape)

export type FullAysFetchingState = z.infer<typeof FullAysFetchingStateSchema>

const ShitImageRoiSchema = z
  .tuple([z.number(), ImageRoiSchema])
  .transform((v) => v[1])
  .pipe(ImageRoiSchema)
  .nullable()

const ShitResultSchema = z
  .tuple([z.number(), AnalysisResultSchema])
  .transform((v) => v[1])
  .pipe(AnalysisResultSchema)
  .nullable()

export type ShitImageRoi = z.infer<typeof ShitImageRoiSchema>

export const FullAysBusyStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["full-ays-busy"]),
    ImageMask: ImageMaskSchema.nullable(),
    ImageRoi: ShitImageRoiSchema,
  })
  .extend(_BaseSchema.shape)

export type FullAysBusyState = z.infer<typeof FullAysBusyStateSchema>

export const FullAysSuccessStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["full-ays-ok"]),
    ImageMask: ImageMaskSchema.nullable(),
    ImageRoi: ShitImageRoiSchema,
    AnalysisResult: ShitResultSchema,
  })
  .extend(_BaseSchema.shape)

export const FullAysFailStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["full-ays-fail"]),
    ErrMsg: z.string().nullable(),
  })
  .extend(_BaseSchema.shape)

export const FullAysStateSchema = z.discriminatedUnion("Kind", [
  FullAysFetchingStateSchema,
  FullAysBusyStateSchema,
  FullAysSuccessStateSchema,
  FullAysFailStateSchema,
])

export type FullAsyState = z.infer<typeof FullAysStateSchema>

export const ParamOnlyAysFetchingStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["params-ays-fetching"]),
  })
  .extend(_BaseSchema.shape)

export const ParamOnlyAysBusyStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["params-ays-busy"]),
  })
  .extend(_BaseSchema.shape)

export const ParamOnlyAysSucceedStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["params-ays-ok"]),
    AnalysisResult: ShitResultSchema,
  })
  .extend(_BaseSchema.shape)

export const ParamOnlyAysFailStateSchema = z
  .object({
    Kind: AnalysisStateKindSchema.extract(["params-ays-fail"]),
  })
  .extend(_BaseSchema.shape)

export const BmdParamOnlyAysStateSchema = z.discriminatedUnion("Kind", [
  ParamOnlyAysFetchingStateSchema,
  ParamOnlyAysBusyStateSchema,
  ParamOnlyAysSucceedStateSchema,
  ParamOnlyAysFailStateSchema,
])

export type BmdParamOnlyAysState = z.infer<typeof BmdParamOnlyAysStateSchema>

export const AnalysisStateSchema = z.discriminatedUnion("Kind", [
  BaseAysStateSchema,
  FullAysFetchingStateSchema,
  FullAysBusyStateSchema,
  FullAysSuccessStateSchema,
  FullAysFailStateSchema,
  ParamOnlyAysFetchingStateSchema,
  ParamOnlyAysBusyStateSchema,
  ParamOnlyAysSucceedStateSchema,
  ParamOnlyAysFailStateSchema,
])

export type AnalysisState = z.infer<typeof AnalysisStateSchema>
