import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"
import {
  QaCalibrationResultSchema,
  QaTrendDataSchema,
  SingleTrendData,
} from "@schema/control/qa-schema.ts"

const startQAEndPoint = makeEndpoint({
  method: "post",
  alias: "startQA",
  path: "/api/ForearmQa/:qaId/scan",
  response: z.any(),
})

const stopQAEndPoint = makeEndpoint({
  method: "post",
  alias: "stopQA",
  path: "/api/ForearmQa/:qaId/calc",
  response: z.any(),
})

const forearmQaApi = makeApi([
  startQAEndPoint,
  stopQAEndPoint,
])

export const forearmQaApiClient = new Zodios(forearmQaApi)
