import { AnalysisStateSchema } from "@schema/analysis/analysis-state-schema"
import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"

const getStatusEndpoint = makeEndpoint({
  method: "get",
  alias: "getStatus",
  path: "/api/analysis/state/scan-id/:scanId",
  response: AnalysisStateSchema.nullable(),
})
const analysisFullEndpoint = makeEndpoint({
  method: "post",
  alias: "analysisFull",
  path: "/api/analysis/:analysisId/scan/:scanId/:scanType/full",
  response: z.any(),
})
const setAnalysisRoiEndpoint = makeEndpoint({
  method: "post",
  alias: "setAnalysisRoi",
  path: "/api/analysis/:analysisId/scan/:scanId/:scanType/roi",
  response: z.any(),
})
const setAnalysisParamEndpoint = makeEndpoint({
  method: "post",
  alias: "setAnalysisParam",
  path: "/api/analysis/:analysisId/scan/:scanType/:scanId/param",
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

