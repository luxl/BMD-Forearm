import { operatorItemSchema, operatorListSchema } from "@schema/operator/operator-schema";
import { Zodios, makeApi, makeEndpoint } from "@zodios/core";
import { z } from "zod";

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


const operatorApi = makeApi([
  getOperatorListEndPoint,
  getOperatorEndPoint
])

export const operatorApiClient = new Zodios(operatorApi)