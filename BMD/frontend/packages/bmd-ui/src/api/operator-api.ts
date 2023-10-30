import { operatorItemSchema, operatorListSchema } from "@schema/operator/operator-schema";
import { Zodios, makeApi, makeEndpoint } from "@zodios/core";
import { z } from "zod";
import { RedirectToLoginPlugin } from "./redirect-to-login-plugin";
import { dBFilterSchema } from "./db-filter";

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
const editOperatorEndPoint = makeEndpoint({
  method: "put",
  alias: "editOperator",
  path: "/api/Operator",
  parameters: [{ name: "addOperator", type: "Body", schema: operatorItemSchema }],
  response: z.any(),
})
const operatorFilterEndPoint = makeEndpoint({
  method: "post",
  alias: "filterOperator",
  path: "/api/Operator/filter",
  parameters: [{ name: "addOperator", type: "Body", schema: dBFilterSchema }],
  response: z.object({
    totalCount: z.number(),
    totalPage: z.number(),
    value: z.array(operatorItemSchema).nullable()
  }),
})
const deleteOperatorEndPoint = makeEndpoint({
  method: "delete",
  alias: "deleteOperator",
  path: "/api/Operator/:id",
  response: z.any(),
})

const operatorApi = makeApi([
  getOperatorListEndPoint,
  getOperatorEndPoint,
  addOperatorEndPoint,
  editOperatorEndPoint,
  operatorFilterEndPoint,
  deleteOperatorEndPoint
])

export const operatorApiClient = new Zodios(operatorApi)
operatorApiClient.use(RedirectToLoginPlugin("/login"))