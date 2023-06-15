import { PatientStudyFilterSchema } from "@schema/management/filter-schema";
import { PatientStudyFilterResponseSchema } from "@schema/management/patient-item.schema";
import { makeApi, makeEndpoint, Zodios } from "@zodios/core";

const filterStudyPatientEndPoint = makeEndpoint({
  method: "post",
  alias: "getPatientStudyListByFilter",
  path: "/api/spect-ct/image-analysis/filter/patient-study",
  response: PatientStudyFilterResponseSchema,
  parameters: [{ name: "filter-patient-study", type: "Body", schema: PatientStudyFilterSchema }]
})

const patientStudyApi = makeApi([
  filterStudyPatientEndPoint
])

export const patientStudyApiClient = new Zodios(patientStudyApi)