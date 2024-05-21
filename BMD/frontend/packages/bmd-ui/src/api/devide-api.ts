import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { z } from "zod"

const shutdownEndpoint = makeEndpoint({
  method: "post",
  alias: "postShutdown",
  path: "/api/device/shutdown",
  response: z.any(),
})
const resetTableAndArmEndpoint = makeEndpoint({
  method: "post",
  alias: "resetTableAndArm",
  path: "/api/device/reset-table-and-arm",
  response: z.any(),
})

const DeviceApi = makeApi([
  shutdownEndpoint,
  resetTableAndArmEndpoint,
])

export const deviceApiClient = new Zodios(DeviceApi)