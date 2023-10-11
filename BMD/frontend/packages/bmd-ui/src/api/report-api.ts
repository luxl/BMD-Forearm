import { reportResultSchema } from "@schema/report/report-schema"
import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"

const getReportEndpoint = makeEndpoint({
  method: "get",
  alias: "getReport",
  path: "/api/analyze/study/:studyId/results",
  response: z.array(reportResultSchema),
})

const reportApi = makeApi([
  getReportEndpoint,
])

export const reportApiClient = new Zodios(reportApi)
