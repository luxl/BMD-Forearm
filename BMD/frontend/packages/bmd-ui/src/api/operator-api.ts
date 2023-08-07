import { operatorItemSchema, operatorListSchema } from "@schema/operator/operator-schema";
import { Zodios, makeApi, makeEndpoint } from "@zodios/core";
import { z } from "zod";
import { RedirectToLoginPlugin } from "./redirect-to-login-plugin";

const getOperatorListEndPoint = makeEndpoint({
  method: "get",
  alias: "getOperatorList",
  path: "/api/Operator",
  response: operatorListSchema,
})
const getOperatorEndPoint = makeEndpoint({
  method: "get",
  alias: "getOperator",
  path: "/api/Operator/:id",
  requestFormat: "json",
  response: operatorItemSchema,
})
const addOperatorEndPoint = makeEndpoint({
  method: "post",
  alias: "addOperator",
  path: "/api/Operator",
  parameters: [{ name: "addOperator", type: "Body", schema: operatorItemSchema }],
  response: z.any(),
})


const operatorApi = makeApi([
  getOperatorListEndPoint,
  getOperatorEndPoint,
  addOperatorEndPoint
])

export const operatorApiClient = new Zodios(operatorApi)
operatorApiClient.use(RedirectToLoginPlugin("/login"))