import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"
import { unpack } from "msgpackr"
import { DoubleEnergyImageSchema } from "@schema/protocol/scan-schema.ts"

const getDoubleEnergyImageDataEndpoint = makeEndpoint({
  method: "get",
  alias: "getDoubleEnergyImageData",
  path: "/api/scan-images/scan-id/:scanId/double-energy",
  response: z.any(),
  //   .transform((data) => {
  //   const doubleEnergyImage = unpack(data)
  //   console.log("sdfsdf", doubleEnergyImage)
  //   return DoubleEnergyImageSchema.parse(doubleEnergyImage)
  // }),
})

const imageApi = makeApi([getDoubleEnergyImageDataEndpoint])

export const imageApiClient = new Zodios(imageApi)
