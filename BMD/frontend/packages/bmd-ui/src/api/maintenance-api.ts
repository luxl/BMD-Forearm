import {
  ActivationStatusSchema,
  ProductSerialNumberSchema,
} from "@schema/maintenance/maintenance-schema"
import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"

const getActivationStatusEndpoint = makeEndpoint({
  method: "get",
  alias: "getActivationStatus",
  path: "/api/System/activation/status",
  response: ActivationStatusSchema,
})

const getProductSerialNumberEndpoint = makeEndpoint({
  method: "get",
  alias: "getProductSerialNumber",
  path: "/api/System/product-serial-number",
  response: ProductSerialNumberSchema,
})

const postActivationEndpoint = makeEndpoint({
  method: "post",
  alias: "postActivation",
  path: "/api/System/activation/activate",
  parameters: [
    {
      name: "postActivation",
      type: "Body",
      schema: z.object({
        token: z.string(),
      }),
    },
  ],
  response: z.any(),
})

const MaintenanceApi = makeApi([
  getActivationStatusEndpoint,
  getProductSerialNumberEndpoint,
  postActivationEndpoint,
])

export const maintenanceApiClient = new Zodios(MaintenanceApi)
