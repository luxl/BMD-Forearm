import { bindProtocolAndStudyRequestBodySchema, protocolItemSchema } from "@schema/study/protocol-scan-schema";
import { makeApi, makeEndpoint, Zodios } from "@zodios/core";
import { z } from "zod";

const getAllProtocolTemplateEndPoint = makeEndpoint({
  method: "get",
  alias: "getAllProtocolTemplate",
  path: "/api/Protocol/template",
  response: protocolItemSchema,
})

const bindProtocolAndStudyEndPoint = makeEndpoint({
  method: "post",
  alias: "bindProtocolAndStudy",
  path: "/api/Study/:id/copy/protocol/:protocolId/last",
  parameters: [{ name: "bind-protocol-study", type: "Body", schema: bindProtocolAndStudyRequestBodySchema }],
  response: z.any(),
})

const ProtocolApi = makeApi([
  getAllProtocolTemplateEndPoint,
  bindProtocolAndStudyEndPoint,
])

export const protocolApiClient = new Zodios(ProtocolApi)