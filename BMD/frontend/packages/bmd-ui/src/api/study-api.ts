import { addStudyInspectRequestBodySchema } from "@schema/protocol/protocol-schema"
import {
  StudyResponseSchema,
  studyImagesSchema,
  studyItemSchema,
} from "@schema/study/study-item-schema"
import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"
import { dBFilterSchema } from "./db-filter"
import { RedirectToLoginPlugin } from "./redirect-to-login-plugin"
import { luxonDate } from "@schema/custom-schema"

const getStudyByPatientEndPoint = makeEndpoint({
  method: "post",
  alias: "getStudyList",
  path: "/api/Study/filter",
  response: StudyResponseSchema,
  parameters: [
    { name: "study-patient", type: "Body", schema: dBFilterSchema },
    {
      name: "containScanResult",
      type: "Query",
      schema: z.boolean().default(false).optional(),
    },
  ],
})
const deleteStudyEndPoint = makeEndpoint({
  method: "delete",
  alias: "deleteStudy",
  path: "/api/Study/:id",
  response: z.any(),
})
const addStudyInspectEndPoint = makeEndpoint({
  method: "post",
  alias: "addStudyInspect",
  path: "/api/Study",
  parameters: [
    {
      name: "add-study-inspect",
      type: "Body",
      schema: addStudyInspectRequestBodySchema,
    },
  ],
  response: z.any(),
})
const getStudyItemEndPoint = makeEndpoint({
  method: "get",
  alias: "getStudyItem",
  path: "/api/Study/:id",
  response: studyItemSchema,
})
const getStudyImageEndPoint = makeEndpoint({
  method: "get",
  alias: "getStudyImage",
  path: "/api/Study/:id/result-images",
  response: studyImagesSchema,
})
const putStudyEndEndPoint = makeEndpoint({
  method: "put",
  alias: "putStudyEnd",
  path: "/api/Study/:id/end",
  response: z.object({
    isDeleted: z.boolean()
  }),
})
const exportExcelEndEndPoint = makeEndpoint({
  method: "post",
  alias: "exportExcel",
  path: "/api/Study/export/excel",
  parameters: [
    {
      name: "export-excel",
      type: "Body",
      schema: z.object({
        start: luxonDate,
        end: luxonDate,
      }),
    },
  ],
  response: z.any(),
})

const StudyApi = makeApi([
  getStudyByPatientEndPoint,
  deleteStudyEndPoint,
  addStudyInspectEndPoint,
  getStudyItemEndPoint,
  getStudyImageEndPoint,
  putStudyEndEndPoint,
  exportExcelEndEndPoint,
])

export const studyApiClient = new Zodios(StudyApi)
studyApiClient.use(RedirectToLoginPlugin("/login"))
