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

const qaApi = makeApi([
  startQAEndPoint,
  stopQAEndPoint,
])

export const qaApiClient = new Zodios(qaApi)
