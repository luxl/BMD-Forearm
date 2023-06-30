import { loginSchema, userInfoSchema } from "@schema/user-schema";
import { makeApi, makeEndpoint, Zodios } from "@zodios/core";
import { z } from "zod";

const loginEndPoint = makeEndpoint({
  method: "post",
  alias: "login",
  path: "/api/User/login",
  requestFormat: "form-data",
  parameters: [{ name: "login", type: "Body", schema: loginSchema }],
  response: userInfoSchema,
})
const logoutEndPoint = makeEndpoint({
  method: "post",
  alias: "logout",
  path: "/api/User/logout",
  response: z.any(),
})
const checkAdminEndPoint = makeEndpoint({
  method: "post",
  alias: "checkAdmin",
  path: "/api/User/check-admin",
  response: z.any(),
})
const checkLogin = makeEndpoint({
  method: "post",
  alias: "checkAuth",
  path: "/api/user/check",
  response: z.any()
})

const userApi = makeApi([
  loginEndPoint,
  logoutEndPoint,
  checkAdminEndPoint,
  checkLogin
])

export const userApiClient = new Zodios(userApi)