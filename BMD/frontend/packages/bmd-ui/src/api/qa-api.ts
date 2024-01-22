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
  path: "/api/QA/:qaId",
  response: z.any(),
})

const stopQAEndPoint = makeEndpoint({
  method: "delete",
  alias: "stopQA",
  path: "/api/QA/:qaId",
  response: z.any(),
})
const saveQAEndPoint = makeEndpoint({
  method: "post",
  alias: "saveQA",
  path: "/api/qa/save/report",
  requestFormat: "binary",
  parameters: [
    {
      name: "QualityAssurance",
      type: "Body",
      schema: z.any(),
    },
  ],
  response: z.any(),
})

const getLatestQaResult = makeEndpoint({
  method: "get",
  alias: "getLatestQaResult",
  path: "/api/QA/latest",
  response: SingleTrendData,
})

const getQaTrendData = makeEndpoint({
  method: "get",
  alias: "getQaTrendData",
  path: "/api/QA/trends",
  response: QaTrendDataSchema,
})

const prepareQaTable = makeEndpoint({
  method: "post",
  alias: "prepareTable",
  path: "/api/QA/prepare-table",
  response: z.any(),
})

const qaApi = makeApi([
  startQAEndPoint,
  stopQAEndPoint,
  saveQAEndPoint,
  getLatestQaResult,
  getQaTrendData,
  prepareQaTable,
])

export const qaApiClient = new Zodios(qaApi)
