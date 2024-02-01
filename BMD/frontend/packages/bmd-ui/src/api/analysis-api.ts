import {
  AnalysisStateSchema,
  FollowUpComparisonHistorySchema,
} from "@schema/analysis/analysis-state-schema"
import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"
import {
  ImageMaskSchema,
  ImageRoi,
  ImageRoiSchema,
} from "@schema/analysis/analysis-roi-schema.ts"
import { pack, Packr, unpack } from "msgpackr"
import { match } from "ts-pattern"
import {
  AnalysisResult,
  AnalysisResultKind,
  AnalysisResultSchema,
} from "@schema/analysis/analysis-result-schema.ts"
import { encode } from "@msgpack/msgpack"
import {
  FractureResultSchema,
  TenYearFractureRequestSchema,
} from "@schema/analysis/ten-year-fracture-schema.ts"
const SpineLabelSchema = z.enum(["L1", "L2", "L3", "L4"])
const IgnoredSpinesSchema = z.array(SpineLabelSchema).optional().nullable()
export type IgnoredSpinesType = z.infer<typeof IgnoredSpinesSchema>

const getStatusEndpoint = makeEndpoint({
  method: "get",
  alias: "getStatus",
  path: "/api/analysis/state/scan-id/:scanId",
  response: z.any().transform((v) => {
    const vv = unpack(v)
    return AnalysisStateSchema.nullable().parse(vv === null ? null : vv[1])
  }),
})
const analysisFullEndpoint = makeEndpoint({
  method: "post",
  alias: "analysisFull",
  path: "/api/analysis/:analysisId/patient/:patientId/study/:studyId/scan/:scanId/:scanType/full",
  requestFormat: "binary",
  parameters: [
    {
      name: "full-ays-req",
      type: "Body",
      schema: z
        .object({
          ImageRoi: ImageRoiSchema.nullable(),
          ImageMask: ImageMaskSchema.nullable(),
          IgnoredSpines: IgnoredSpinesSchema,
        })
        .transform((v) =>
          encode({
            ImageRoi: RoiToMessagePackUnion(v.ImageRoi),
            ImageMask: v.ImageMask,
            IgnoredSpines: v.IgnoredSpines,
          }),
        ),
    },
  ],
  response: z.any(),
})

const analysisFullButIgnoreMaskForRoiEndpoint = makeEndpoint({
  method: "post",
  alias: "analysisFullButIgnoreMaskForRoi",
  path: "/api/analysis/:analysisId/patient/:patientId/study/:studyId/scan/:scanId/:scanType/full/ignore-mask-for-roi",
  requestFormat: "binary",
  parameters: [
    {
      name: "full-ays-req",
      type: "Body",
      schema: z
        .object({
          ImageRoi: ImageRoiSchema.nullable(),
          ImageMask: ImageMaskSchema.nullable(),
          IgnoredSpines: IgnoredSpinesSchema,
        })
        .transform((v) =>
          encode({
            ImageRoi: RoiToMessagePackUnion(v.ImageRoi),
            ImageMask: v.ImageMask,
            IgnoredSpines: v.IgnoredSpines,
          }),
        ),
    },
  ],
  response: z.any(),
})

const setAnalysisRoiEndpoint = makeEndpoint({
  method: "post",
  alias: "calcImageRoiAndMask",
  path: "/api/analysis/:analysisId/patient/:patientId/study/:studyId/scan/:scanId/:scanType/roi",
  requestFormat: "binary",
  parameters: [
    {
      name: "roi-ays-req",
      type: "Body",
      schema: z
        .object({
          ImageRoi: ImageRoiSchema.nullable(),
          ImageMask: ImageMaskSchema.nullable(),
        })
        .transform((v) =>
          encode({
            ImageRoi: RoiToMessagePackUnion(v.ImageRoi),
            ImageMask: v.ImageMask,
          }),
        ),
    },
  ],
  response: z.any(),
})

function RoiToMessagePackUnion(roi: ImageRoi | null) {
  const x = match<ImageRoi | null, [number, ImageRoi] | null>(roi)
    .with({ Kind: "base-roi" }, (v) => [0, v])
    .with({ Kind: "atypical-femur-roi" }, (v) => [0, v])
    .with({ Kind: "biFemur-roi" }, (v) => [1, v])
    .with({ Kind: "forearm-roi" }, (v) => [2, v])
    .with({ Kind: "full-body-roi" }, (v) => [3, v])
    .with({ Kind: "hand-roi" }, (v) => [4, v])
    .with({ Kind: "kid-roi" }, (v) => [5, v])
    .with({ Kind: "lateral-spine-roi" }, (v) => [6, v])
    .with({ Kind: "left-femur-roi" }, (v) => [7, v])
    .with({ Kind: "orthopedic-hip-roi" }, (v) => [8, v])
    .with({ Kind: "orthopedic-knee-roi" }, (v) => [9, v])
    .with({ Kind: "orthostatic-spine-roi" }, (v) => [10, v])
    .with({ Kind: "right-femur-roi" }, (v) => [11, v])
    .with({ Kind: "small-animal-roi" }, (v) => [12, v])
    .with({ Kind: "water-model-roi" }, (v) => [13, v])
    .with(null, () => null)
    .exhaustive()
  // console.log("roi msg-pack union(should not be null): ", x)
  return x
}

function ResultToMessagePackUnion(result: AnalysisResult) {
  return match<AnalysisResultKind, [number, AnalysisResult]>(result.Kind)
    .with("base-result", () => [-1, result])
    .with("atypical-femur-result", () => [0, result])
    .with("biFemur-result", () => [1, result])
    .with("forearm-result", () => [2, result])
    .with("full-body-result", () => [3, result])
    .with("hand-result", () => [4, result])
    .with("kid-result", () => [5, result])
    .with("lateral-spine-result", () => [6, result])
    .with("left-femur-result", () => [7, result])
    .with("orthopedic-hip-result", () => [8, result])
    .with("orthopedic-knee-result", () => [9, result])
    .with("orthostatic-spine-result", () => [10, result])
    .with("right-femur-result", () => [11, result])
    .with("small-animal-result", () => [12, result])
    .with("water-model-result", () => [13, result])
    .exhaustive()
}

const setAnalysisParamEndpoint = makeEndpoint({
  method: "post",
  alias: "calcBmdParams",
  path: "/api/analysis/:analysisId/patient/:patientId/study/:studyId/scan/:scanType/:scanId/param",
  requestFormat: "binary",
  parameters: [
    {
      name: "param-ays-req",
      type: "Body",
      schema: z
        .object({
          ImageRoi: ImageRoiSchema.nullable(),
          ImageMask: ImageMaskSchema.nullable(),
          IgnoredSpines: IgnoredSpinesSchema,
        })
        .transform((v) =>
          encode({
            ImageRoi: RoiToMessagePackUnion(v.ImageRoi),
            ImageMask: v.ImageMask,
            IgnoredSpines: v.IgnoredSpines,
          }),
        ),
    },
  ],
  response: z.any(),
})

const saveAnalysisResultEndpoint = makeEndpoint({
  method: "post",
  alias: "saveAnalysisResult",
  path: "/api/analysis/:analysisId/scan/:scanId/operator/:operatorId/save",
  requestFormat: "binary",
  parameters: [
    {
      name: "save-ays-req",
      type: "Body",
      schema: z
        .object({
          ImageRoi: ImageRoiSchema.nullable(),
          ImageMask: ImageMaskSchema.nullable(),
          AnalysisResult: AnalysisResultSchema,
        })
        .transform((v) => {
          // use @msgpack/msgpack instead of msgpackr which has bug
          return encode({
            ImageRoi: RoiToMessagePackUnion(v.ImageRoi),
            ImageMask: v.ImageMask,
            AnalysisResult: ResultToMessagePackUnion(v.AnalysisResult),
          })
        }),
    },
  ],
  response: z.any(),
})

const finishedAnalysisEndpoint = makeEndpoint({
  method: "post",
  alias: "finishedAnalysis",
  path: "/api/analysis/:analysisId/scan/:scanId/finish",
  response: z.any(),
})

// followUpComparison data
const getFollowUpComparisonEndpoint = makeEndpoint({
  method: "get",
  alias: "getFollowUpComparison",
  path: "/api/analyze/patient/:patientId/history",
  response: FollowUpComparisonHistorySchema,
})

const calcTenYearFractureRiskEndpoint = makeEndpoint({
  method: "post",
  alias: "calcTenYearFractureRisk",
  path: "/api/analysis/fracture-risk",
  parameters: [
    {
      name: "fracture-risk",
      type: "Body",
      schema: TenYearFractureRequestSchema,
    },
  ],
  response: FractureResultSchema,
})

const analysisApi = makeApi([
  getStatusEndpoint,
  analysisFullEndpoint,
  analysisFullButIgnoreMaskForRoiEndpoint,
  setAnalysisRoiEndpoint,
  setAnalysisParamEndpoint,
  saveAnalysisResultEndpoint,
  finishedAnalysisEndpoint,
  getFollowUpComparisonEndpoint,
  calcTenYearFractureRiskEndpoint,
])

export const analysisApiClient = new Zodios(analysisApi)
