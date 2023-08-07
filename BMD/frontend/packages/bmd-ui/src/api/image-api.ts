import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"

const getDoubleEnergyImageDataEndpoint = makeEndpoint({
  method: "get",
  alias: "getDoubleEnergyImageData",
  path: "/api/scan-images/scan-id/:scanId/double-energy",
  response: z.any(),
})

const imageApi = makeApi([getDoubleEnergyImageDataEndpoint])

export const imageApiClient = new Zodios(imageApi)
