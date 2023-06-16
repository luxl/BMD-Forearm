import { PatientFilterResponseSchema, patientItemSchema } from "@schema/patient/patient-item-schema";
import { makeApi, makeEndpoint, Zodios } from "@zodios/core";
import { dBFilter, dBFilterSchema } from "./db-filter";
import { z } from "zod";


const filterPatientEndPoint = makeEndpoint({
  method: "post",
  alias: "getPatientListByFilter",
  path: "/api/Patient/filter",
  response: PatientFilterResponseSchema,
  parameters: [{ name: "filter-patient-list", type: "Body", schema: dBFilterSchema }]
})
const deletePatientEndPoint = makeEndpoint({
  method: "delete",
  alias: "deletePatient",
  path: "/api/Patient/:id",
  response: z.any(),
})

const patientStudyApi = makeApi([
  filterPatientEndPoint,
  deletePatientEndPoint,
])

export const patientApiClient = new Zodios(patientStudyApi)