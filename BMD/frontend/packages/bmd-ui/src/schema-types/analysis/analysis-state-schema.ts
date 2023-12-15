import { AnalysisResultSchema } from "@schema/analysis/analysis-result-schema.ts"
import {
  ImageMaskSchema,
  ImageRoiSchema,
} from "@schema/analysis/analysis-roi-schema.ts"
import { luxonDate } from "@schema/custom-schema"
import { z } from "zod"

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
    // Kind: AnalysisStateKindSchema.extract(["base-ays-state"]),
    Kind: z.literal("base-ays-state"),
  })
  .extend(_BaseSchema.shape)

export type BaseAysState = z.infer<typeof BaseAysStateSchema>

export const FullAysFetchingStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["full-ays-fetching"]),
    Kind: z.literal("full-ays-fetching"),
  })
  .extend(_BaseSchema.shape)

export type FullAysFetchingState = z.infer<typeof FullAysFetchingStateSchema>

const ShitImageRoiSchema = z
  .tuple([z.number(), ImageRoiSchema])
  .transform((v) => v[1])
  .pipe(ImageRoiSchema)
  .nullable()
export type ShitImageRoi = z.infer<typeof ShitImageRoiSchema>

const ShitResultSchema = z
  .tuple([z.number(), AnalysisResultSchema])
  .transform((v) => v[1])
  .pipe(AnalysisResultSchema)
  .nullable()
export type ShitResult = z.infer<typeof ShitResultSchema>

export const FullAysBusyStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["full-ays-busy"]),
    Kind: z.literal("full-ays-busy"),
    ImageMask: ImageMaskSchema.nullable(),
    ImageRoi: ShitImageRoiSchema.or(ImageRoiSchema),
  })
  .extend(_BaseSchema.shape)

export type FullAysBusyState = z.infer<typeof FullAysBusyStateSchema>

export const FullAysSuccessStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["full-ays-ok"]),
    Kind: z.literal("full-ays-ok"),
    ImageMask: ImageMaskSchema.nullable(),
    ImageRoi: ShitImageRoiSchema.or(ImageRoiSchema),
    AnalysisResult: ShitResultSchema.or(AnalysisResultSchema),
  })
  .extend(_BaseSchema.shape)

export const FullAysFailStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["full-ays-fail"]),
    Kind: z.literal("full-ays-fail"),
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
    // Kind: AnalysisStateKindSchema.extract(["params-ays-fetching"]),
    Kind: z.literal("params-ays-fetching"),
  })
  .extend(_BaseSchema.shape)

export const ParamOnlyAysBusyStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["params-ays-busy"]),
    Kind: z.literal("params-ays-busy"),
  })
  .extend(_BaseSchema.shape)

export const ParamOnlyAysSucceedStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["params-ays-ok"]),
    Kind: z.literal("params-ays-ok"),
    ImageMask: ImageMaskSchema.nullable(),
    ImageRoi: ShitImageRoiSchema.or(ImageRoiSchema),
    AnalysisResult: ShitResultSchema.or(AnalysisResultSchema),
  })
  .extend(_BaseSchema.shape)

export const ParamOnlyAysFailStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["params-ays-fail"]),
    Kind: z.literal("params-ays-fail"),
  })
  .extend(_BaseSchema.shape)

export const BmdParamOnlyAysStateSchema = z.discriminatedUnion("Kind", [
  ParamOnlyAysFetchingStateSchema,
  ParamOnlyAysBusyStateSchema,
  ParamOnlyAysSucceedStateSchema,
  ParamOnlyAysFailStateSchema,
])

export type BmdParamOnlyAysState = z.infer<typeof BmdParamOnlyAysStateSchema>

export const RoiAysFetchingStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["roi-ays-fetching"]),
    Kind: z.literal("roi-ays-fetching"),
  })
  .extend(_BaseSchema.shape)

export const RoiAysBusyStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["roi-ays-busy"]),
    Kind: z.literal("roi-ays-busy"),
  })
  .extend(_BaseSchema.shape)

export const RoiSucceedStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["roi-ays-ok"]),
    Kind: z.literal("roi-ays-ok"),

    ImageRoi: ShitImageRoiSchema.or(ImageRoiSchema),
    ImageMask: ImageMaskSchema.nullable(),
    AnalysisResult: ShitResultSchema.or(AnalysisResultSchema),
  })
  .extend(_BaseSchema.shape)

export const RoiAysFailStateSchema = z
  .object({
    // Kind: AnalysisStateKindSchema.extract(["roi-ays-fail"]),
    Kind: z.literal("roi-ays-fail"),
  })
  .extend(_BaseSchema.shape)

export const FollowUpComparisonHistorySchema = z.object({
  analyzeResults: z
    .array(
      z.object({
        result: z.any(),
        type: z.string(),
        scanTime: z.string().nullable(),
      }),
    )
    .nullable(),
  patientBirthday: z.string(),
})

export type FollowUpComparisonHistoryType = z.infer<
  typeof FollowUpComparisonHistorySchema
>

export const RoiAysStateSchema = z.discriminatedUnion("Kind", [
  RoiAysFetchingStateSchema,
  RoiAysBusyStateSchema,
  RoiSucceedStateSchema,
  RoiAysFailStateSchema,
])

export const AnalysisStateSchema = z.discriminatedUnion("Kind", [
  BaseAysStateSchema,
  FullAysFetchingStateSchema,
  FullAysBusyStateSchema,
  FullAysSuccessStateSchema,
  FullAysFailStateSchema,
  RoiAysFetchingStateSchema,
  RoiAysBusyStateSchema,
  RoiSucceedStateSchema,
  RoiAysFailStateSchema,
  ParamOnlyAysFetchingStateSchema,
  ParamOnlyAysBusyStateSchema,
  ParamOnlyAysSucceedStateSchema,
  ParamOnlyAysFailStateSchema,
])

export type AnalysisState = z.infer<typeof AnalysisStateSchema>
