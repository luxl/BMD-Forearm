import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"

const getReportEndpoint = makeEndpoint({
  method: "get",
  alias: "getReport",
  path: "/api/analyze/study/:studyId/results",
  response: z.any(),
})

const reportApi = makeApi([
  getReportEndpoint,
])

export const reportApiClient = new Zodios(reportApi)
