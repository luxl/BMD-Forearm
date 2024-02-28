import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"
import {
  QaCalibrationResultSchema,
  QaTrendDataSchema,
  SingleTrendData,
} from "@schema/control/qa-schema.ts"
import { LastQaResultSchema } from "@schema/control/forearm-qa-schema"

const startQAEndPoint = makeEndpoint({
  method: "post",
  alias: "startQA",
  path: "/api/ForearmQa/:qaId/scan",
  response: z.any(),
})

// 计算结果接口
const getResultQAEndPoint = makeEndpoint({
  method: "post",
  alias: "getResultQA",
  path: "/api/ForearmQa/:qaId/calc",
  response: z.any(),
})

//  结果接口
const getLastResultQAEndPoint = makeEndpoint({
  method: "get",
  alias: "getLastResultQA",
  path: "/api/ForearmQa/last",
  response: LastQaResultSchema,
})

const forearmQaApi = makeApi([
  startQAEndPoint,
  getResultQAEndPoint,
  getLastResultQAEndPoint,
])

export const forearmQaApiClient = new Zodios(forearmQaApi)
