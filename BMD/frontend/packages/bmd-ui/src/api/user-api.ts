import { loginSchema, registerSchema, userInfoSchema } from "@schema/user-schema";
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
const checkLoginEndPointer = makeEndpoint({
  method: "post",
  alias: "checkAuth",
  path: "/api/user/check",
  response: z.any()
})
const userRegisterEndPointer = makeEndpoint({
  method: "post",
  alias: "userRegister",
  path: "/api/User/register",
  parameters: [{ name: "userRegister", type: "Body", schema: registerSchema }],
  response: z.any()
})
const changePasswordEndPointer = makeEndpoint({
  method: "post",
  alias: "changePassword",
  path: "/api/User/change-password",
  parameters: [{
    name: "changePassword", type: "Body", schema: z.object({
      oldPassword: z.string().nullable(),
      newPassword: z.string().nullable()
    })
  }],
  response: z.any()
})

const userApi = makeApi([
  loginEndPoint,
  logoutEndPoint,
  checkAdminEndPoint,
  checkLoginEndPointer,
  userRegisterEndPointer,
  changePasswordEndPointer,
])

export const userApiClient = new Zodios(userApi)