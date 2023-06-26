import { loginSchema, userInfoSchema } from "@schema/user-schema";
import { makeApi, makeEndpoint, Zodios } from "@zodios/core";

const loginEndPoint = makeEndpoint({
  method: "post",
  alias: "login",
  path: "/api/User/login",
  parameters: [{ name: "filter-patient-study", type: "Body", schema: loginSchema }],
  response: userInfoSchema,
})

const userApi = makeApi([
  loginEndPoint
])

export const userApiClient = new Zodios(userApi)