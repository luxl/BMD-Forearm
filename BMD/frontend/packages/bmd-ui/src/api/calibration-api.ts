import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"

const startCalibrationEndPoint = makeEndpoint({
  method: "post",
  alias: "startCalibration",
  path: "/api/ForearmFlatField/:scanId/start",
  response: z.any(),
})
const stopCalibrationEndPoint = makeEndpoint({
  method: "post",
  alias: "stopCalibration",
  path: "/api/ForearmFlatField/:scanId/stop",
  response: z.any(),
})
const resetCalibrationEndPoint = makeEndpoint({
  method: "post",
  alias: "resetCalibration",
  path: "/api/ForearmFlatField/reset",
  response: z.any(),
})

const CalibrationApi = makeApi([
  startCalibrationEndPoint,
  stopCalibrationEndPoint,
  resetCalibrationEndPoint,

])

export const calibrationApiClient = new Zodios(CalibrationApi)
