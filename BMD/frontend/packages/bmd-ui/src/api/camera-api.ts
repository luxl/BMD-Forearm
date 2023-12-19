import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"

const openCameraEndpoint = makeEndpoint({
  method: "post",
  alias: "openCamera",
  path: "/api/Camera/open",
  response: z.any(),
})
const closeCameraEndpoint = makeEndpoint({
  method: "post",
  alias: "closeCamera",
  path: "/api/Camera/close",
  response: z.any(),
})

const cameraApi = makeApi([
  openCameraEndpoint,
  closeCameraEndpoint,
])

export const cameraApiClient = new Zodios(cameraApi)
