import { makeApi, makeEndpoint, Zodios } from "@zodios/core";
import { dBFilter, dBFilterSchema } from "./db-filter";
import { z } from "zod";
import { StudyResponseSchema } from "@schema/study/study-item-schema";


const getStudyByPatientEndPoint = makeEndpoint({
  method: "post",
  alias: "getStudyList",
  path: "/api/Study/filter",
  response: StudyResponseSchema,
  parameters: [{ name: "filter-patient-list", type: "Body", schema: dBFilterSchema }]
})
const deleteStudyEndPoint = makeEndpoint({
  method: "delete",
  alias: "deleteStudy",
  path: "/api/Study/:id",
  response: z.any(),
})

const StudyApi = makeApi([
  getStudyByPatientEndPoint,
  deleteStudyEndPoint,
])

export const studyApiClient = new Zodios(StudyApi)