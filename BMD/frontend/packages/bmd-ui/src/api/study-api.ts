import { addStudyInspectRequestBodySchema, scanItemSchema } from "@schema/protocol/protocol-scan-schema";
import { StudyResponseSchema, studyItemSchema } from "@schema/study/study-item-schema";
import { makeApi, makeEndpoint, Zodios } from "@zodios/core";
import { z } from "zod";
import { dBFilterSchema } from "./db-filter";


const getStudyByPatientEndPoint = makeEndpoint({
  method: "post",
  alias: "getStudyList",
  path: "/api/Study/filter",
  response: StudyResponseSchema,
  parameters: [{ name: "study-patient", type: "Body", schema: dBFilterSchema }]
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
  parameters: [{ name: "add-study-inspect", type: "Body", schema: addStudyInspectRequestBodySchema }],
  response: z.any(),
})
const getStudyItemEndPoint = makeEndpoint({
  method: "get",
  alias: "getStudyItem",
  path: "/api/Study/:id",
  response: studyItemSchema,
})


const StudyApi = makeApi([
  getStudyByPatientEndPoint,
  deleteStudyEndPoint,
  addStudyInspectEndPoint,
  getStudyItemEndPoint,
])

export const studyApiClient = new Zodios(StudyApi)