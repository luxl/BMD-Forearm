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
const saveEndPoint = makeEndpoint({
  method: "post",
  alias: "saveReport",
  path: "/api/Protocol/:id/report/save",
  requestFormat: "binary",
  parameters: [
    {
      name: "autoSaveReport",
      type: "Body",
      schema: z.any()
    }],
  response: z.any(),
})
const reportApi = makeApi([
  getReportEndpoint,
  getReportTemplateEndpoint,
  saveEndPoint,
])

export const reportApiClient = new Zodios(reportApi)
