import { reportResultSchema } from "@schema/report/report-schema"
import { ReportTemplateSchema } from "@schema/system/system-schema"
import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"

const getReportEndpoint = makeEndpoint({
  method: "get",
  alias: "getReport",
  path: "/api/analyze/study/:studyId/results",
  response: z.array(reportResultSchema),
})
const getReportTemplateEndpoint = makeEndpoint({
  method: "get",
  alias: "getReportTemplate",
  path: "/api/Protocol/:id/report-template",
  response: ReportTemplateSchema,
})

const reportApi = makeApi([
  getReportEndpoint,
  getReportTemplateEndpoint,
])

export const reportApiClient = new Zodios(reportApi)
