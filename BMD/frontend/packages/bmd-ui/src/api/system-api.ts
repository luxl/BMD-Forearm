import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { dBFilterSchema } from "./db-filter"
import { z } from "zod"
import { protocolItemSchema } from "@schema/protocol/protocol-schema"
import { FunctionSchema } from "@schema/system/system-schema"

const getFunctionalEndpoint = makeEndpoint({
  method: "get",
  alias: "getFunctional",
  path: "/api/System/setting/functional",
  response: FunctionSchema,
})
const setFunctionalEndpoint = makeEndpoint({
  method: "put",
  alias: "setFunctional",
  path: "/api/System/setting/functional",
  parameters: [{ name: "addTemplate", type: "Body", schema: FunctionSchema }],
  response: z.any(),
})
const deleteProtocolTemplateEndpoint = makeEndpoint({
  method: "post",
  alias: "deleteProtocolTemplate",
  path: "/api/Protocol/template/:id",
  response: z.any(),
})

const SystemApi = makeApi([
  getFunctionalEndpoint,
  setFunctionalEndpoint,
  deleteProtocolTemplateEndpoint,
])

export const systemApiClient = new Zodios(SystemApi)