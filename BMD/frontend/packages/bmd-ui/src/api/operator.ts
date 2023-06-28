import { operatorListSchema } from "@schema/operator/operator-schema";
import { Zodios, makeApi, makeEndpoint } from "@zodios/core";

const getOperatorListEndPoint = makeEndpoint({
  method: "get",
  alias: "getOperatorList",
  path: "/api/Operator",
  response: operatorListSchema,
})


const operatorApi = makeApi([
  getOperatorListEndPoint
])

export const operatorApiClient = new Zodios(operatorApi)