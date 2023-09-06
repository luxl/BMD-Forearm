import { AnalysisStateSchema } from "@schema/analysis/analysis-state-schema"
import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"
import {
  ImageMaskSchema,
  ImageRoiSchema,
} from "@schema/analysis/analysis-roi-schema.ts"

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
      schema: z.object({ ImageRoi: ImageRoiSchema.nullable() }),
    },
  ],
  response: z.any(),
})
const setAnalysisParamEndpoint = makeEndpoint({
  method: "post",
  alias: "calcBmdParams",
  path: "/api/analysis/:analysisId/patient/:patientId/study/:studyId/scan/:scanType/:scanId/param",
  parameters: [
    {
      name: "param-ays-req",
      type: "Body",
      schema: z.object({
        ImageRoi: ImageRoiSchema.nullable(),
        ImageMask: ImageMaskSchema.nullable(),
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

const analysisApi = makeApi([
  getStatusEndpoint,
  analysisFullEndpoint,
  setAnalysisRoiEndpoint,
  setAnalysisParamEndpoint,
  finishedAnalysisEndpoint,
])

export const analysisApiClient = new Zodios(analysisApi)
