import { PatientFilterResponseSchema, patientItemSchema } from "@schema/management/patient-item.schema";
import { makeApi, makeEndpoint, Zodios } from "@zodios/core";
import { dBFilter, dBFilterSchema } from "./db-filter";


const filterPatientEndPoint = makeEndpoint({
  method: "post",
  alias: "getPatientListByFilter",
  path: "/api/Patient/filter",
  response: PatientFilterResponseSchema,
  parameters: [{ name: "filter-patient-list", type: "Body", schema: dBFilterSchema }]
})

const patientStudyApi = makeApi([
  filterPatientEndPoint
])

export const patientApiClient = new Zodios(patientStudyApi)