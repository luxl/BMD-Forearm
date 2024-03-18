import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"
import { AO, pipe } from "@mobily/ts-belt"
import { unpack } from "msgpackr"
import { FullBodyExtraPngImage } from "@schema/protocol/scan-schema.ts"

const getDoubleEnergyImageDataEndpoint = makeEndpoint({
  method: "get",
  alias: "getDoubleEnergyImageData",
  path: "/api/scan-images/scan-id/:scanId/double-energy",
  response: z.any(),
})

const getFullBodyExtraPngImageDataEndpoint = makeEndpoint({
  method: "get",
  alias: "getFullBodyExtraPngImageData",
  path: "/api/scan-images/scan-id/:scanId/full-body-extra-png-image",
  response: z.any(),
})

const imageApi = makeApi([
  getDoubleEnergyImageDataEndpoint,
  getFullBodyExtraPngImageDataEndpoint,
])

export const imageApiClient = new Zodios(imageApi)

export async function getFullBodyExtraPngImage(scanId: string) {
  const pngImage = pipe(
    AO.make(
      imageApiClient.getFullBodyExtraPngImageData({
        params: { scanId: scanId },
        responseType: "arraybuffer",
      }),
    ),
    AO.map(unpack),
    AO.map((v) => v as FullBodyExtraPngImage),
  )
  return await pngImage
}
