import { ControlResultSchema } from "@schema/control/control-result-schema"
import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"

const getResultEndpoint = makeEndpoint({
  method: "get",
  alias: "getResult",
  path: "/api/control",
  response: ControlResultSchema,
})

const startEndpoint = makeEndpoint({
  method: "post",
  alias: "start",
  path: "/api/control/start",
  response: z.any(),
})

const finishedEndpoint = makeEndpoint({
  method: "post",
  alias: "finished",
  path: "/api/control/finished",
  response: z.any(),
})

const controlApi = makeApi([
  startEndpoint,
  getResultEndpoint,
  finishedEndpoint,
])

export const controlApiClient = new Zodios(controlApi)
