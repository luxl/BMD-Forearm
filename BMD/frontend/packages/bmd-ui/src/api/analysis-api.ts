import { AnalysisStateSchema } from "@schema/analysis/analysis-state-schema"
import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"
import {
  ImageMask,
  ImageMaskSchema,
  ImageRoi,
  ImageRoiSchema,
} from "@schema/analysis/analysis-roi-schema.ts"
import { pack } from "msgpackr"
import { match } from "ts-pattern"

const getStatusEndpoint = makeEndpoint({
  method: "get",
  alias: "getStatus",
  path: "/api/analysis/state/scan-id/:scanId",
  response: AnalysisStateSchema.nullable(),
})
const analysisFullEndpoint = makeEndpoint({
  method: "post",
  alias: "analysisFull",
  path: "/api/analysis/:analysisId/patient/:patientId/study/:studyId/scan/:scanId/:scanType/full",
  response: z.any(),
})
const setAnalysisRoiEndpoint = makeEndpoint({
  method: "post",
  alias: "calcImageRoiAndMask",
  path: "/api/analysis/:analysisId/patient/:patientId/study/:studyId/scan/:scanId/:scanType/roi",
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
          pack(serializeToMessagePackUnion(v.ImageRoi, v.ImageMask)),
        ),
    },
  ],
  response: z.any(),
})

function serializeToMessagePackUnion(
  roi: ImageRoi | null,
  mask: ImageMask | null,
): {
  ImageRoi: [number, ImageRoi] | null
  ImageMask: ImageMask | null
} {
  const rr = match<ImageRoi | null, [number, ImageRoi] | null>(roi)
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
    .otherwise(() => null)
  return { ImageRoi: rr, ImageMask: mask }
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
        })
        .transform((v) =>
          pack(serializeToMessagePackUnion(v.ImageRoi, v.ImageMask)),
        ),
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

const analysisApi = makeApi([
  getStatusEndpoint,
  analysisFullEndpoint,
  setAnalysisRoiEndpoint,
  setAnalysisParamEndpoint,
  finishedAnalysisEndpoint,
])

export const analysisApiClient = new Zodios(analysisApi)
