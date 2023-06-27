import { bindProtocolAndStudyRequestBodySchema, protocolTemplateSchema } from "@schema/protocol/protocol-scan-schema";
import { Zodios, makeApi, makeEndpoint } from "@zodios/core";
import { z } from "zod";

const getAllProtocolTemplateEndPoint = makeEndpoint({
  method: "get",
  alias: "getAllProtocolTemplate",
  path: "/api/Protocol/template",
  response: protocolTemplateSchema,
})

const bindProtocolAndStudyEndPoint = makeEndpoint({
  method: "post",
  alias: "bindProtocolAndStudy",
  path: "/api/Study/:id/copy/protocol/:protocolId/last",
  response: z.any(),
})

const ProtocolApi = makeApi([
  getAllProtocolTemplateEndPoint,
  bindProtocolAndStudyEndPoint,
])

export const protocolApiClient = new Zodios(ProtocolApi)