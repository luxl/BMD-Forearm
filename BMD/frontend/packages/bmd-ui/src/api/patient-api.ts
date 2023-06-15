import { PatientFilterResponseSchema } from "@schema/management/patient-item.schema";
import { makeApi, makeEndpoint, Zodios } from "@zodios/core";
import { dBFilter, dBFilterSchema } from "./db-filter";


const filterPatientEndPoint = makeEndpoint({
  method: "get",
  alias: "getPatientListByFilter",
  path: "/api/Patient/filter",
  response: PatientFilterResponseSchema,
  parameters: [{ name: "filter-patient-study", type: "Body", schema: dBFilterSchema }]
})

const patientStudyApi = makeApi([
  filterPatientEndPoint
])

export const patientApiClient = new Zodios(patientStudyApi)