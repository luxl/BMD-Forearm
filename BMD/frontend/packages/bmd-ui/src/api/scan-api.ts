import { protocolTemplateSchema } from "@schema/protocol/protocol-schema";
import {
  DoubleEnergyImageSchema,
  scanItemSchema,
  scanModeSchema,
  setScanItemSchema,
} from "@schema/protocol/scan-schema";
import { Zodios, makeApi, makeEndpoint } from "@zodios/core";
import { z } from "zod";

const getScanEndPoint = makeEndpoint({
  method: "get",
  alias: "getScan",
  path: "/api/Scan/:id",
  response: scanItemSchema,
});

const setScanEndPoint = makeEndpoint({
  method: "put",
  alias: "setScan",
  path: "/api/Scan",
  parameters: [{ name: "set-scan", type: "Body", schema: setScanItemSchema }],
  response: scanItemSchema,
});

const getScanModeEndPoint = makeEndpoint({
  method: "get",
  alias: "getScanMode",
  path: "/api/Scan/:scanId/mode",
  response: z.array(scanModeSchema),
});

const getScanImageEndPoint = makeEndpoint({
  method: "get",
  alias: "getScanImage",
  path: "/api/Scan/:scanId/image",
  response: DoubleEnergyImageSchema,
});

const ScanApi = makeApi([
  getScanEndPoint,
  setScanEndPoint,
  getScanModeEndPoint,
  getScanImageEndPoint,
]);

export const scanApiClient = new Zodios(ScanApi);
