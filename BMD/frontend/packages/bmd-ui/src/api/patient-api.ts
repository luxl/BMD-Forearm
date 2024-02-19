import {
  HisPatientInfoSchema,
  PatientFilterResponseSchema,
  patientItemSchema,
} from "@schema/patient/patient-item-schema"
import { makeApi, makeEndpoint, Zodios } from "@zodios/core"
import { dBFilter, dBFilterSchema } from "./db-filter"
import { z } from "zod"
import { RedirectToLoginPlugin } from "@api/redirect-to-login-plugin.ts"

const filterPatientEndPoint = makeEndpoint({
  method: "post",
  alias: "getPatientListByFilter",
  path: "/api/Patient/filter",
  response: PatientFilterResponseSchema,
  parameters: [
    { name: "filter-patient-list", type: "Body", schema: dBFilterSchema },
  ],
})
const registerPatientEndPoint = makeEndpoint({
  method: "post",
  alias: "registerPatient",
  path: "/api/Patient/register",
  parameters: [
    { name: "register-patient", type: "Body", schema: patientItemSchema },
  ],
  response: z.any(),
})
const deletePatientEndPoint = makeEndpoint({
  method: "delete",
  alias: "deletePatient",
  path: "/api/Patient/:id",
  response: z.any(),
})
const getPatientEndPoint = makeEndpoint({
  method: "get",
  alias: "getPatient",
  path: "/api/Patient/:id",
  response: patientItemSchema,
})
const changePatientEndPoint = makeEndpoint({
  method: "put",
  alias: "changePatient",
  path: "/api/Patient",
  parameters: [
    { name: "put-patient", type: "Body", schema: patientItemSchema },
  ],
  response: z.any(),
})
const getPatientHisEndPoint = makeEndpoint({
  method: "get",
  alias: "getPatientHis",
  path: "/api/Patient/his/:externalId",
  response: z.any(),
})
const testPatientHisEndPoint = makeEndpoint({
  method: "post",
  alias: "testPatientHis",
  path: "/api/Patient/his/test",
  response: z.any(),
})

const patientStudyApi = makeApi([
  filterPatientEndPoint,
  deletePatientEndPoint,
  registerPatientEndPoint,
  changePatientEndPoint,
  getPatientEndPoint,
  getPatientHisEndPoint,
  testPatientHisEndPoint,
])

export const patientApiClient = new Zodios(patientStudyApi)
patientApiClient.use(RedirectToLoginPlugin("/login"))
