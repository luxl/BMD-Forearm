import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"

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
      schema: z.any()
    }],
  response: z.any(),
})

const qaApi = makeApi([
  startQAEndPoint,
  stopQAEndPoint,
  saveQAEndPoint,
])

export const qaApiClient = new Zodios(qaApi)
