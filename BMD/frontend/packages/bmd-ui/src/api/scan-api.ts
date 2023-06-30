import { protocolTemplateSchema, } from "@schema/protocol/protocol-schema";
import { scanItemSchema, setScanItemSchema } from "@schema/protocol/scan-schema";
import { Zodios, makeApi, makeEndpoint } from "@zodios/core";
import { z } from "zod";

const getScanEndPoint = makeEndpoint({
  method: "get",
  alias: "getScan",
  path: "/api/Scan/:id",
  response: scanItemSchema,
})

const setScanEndPoint = makeEndpoint({
  method: "post",
  alias: "setScan",
  path: "/api/Scan",
  parameters: [
    { name: "data", type: "Body", schema: setScanItemSchema }
  ],
  response: scanItemSchema,
})

const ScanApi = makeApi([
  getScanEndPoint,
  setScanEndPoint,
])

export const scanApiClient = new Zodios(ScanApi)