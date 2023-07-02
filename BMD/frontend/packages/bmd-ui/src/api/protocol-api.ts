import {protocolItemSchema, protocolTemplateSchema} from "@schema/protocol/protocol-schema";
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
  response: z.object({
    id: z.string().uuid(),
    description: z.string().nullable(),
    name: z.string().nullable()
  }),
})

const getProtocolDetailsEndpoint = makeEndpoint({
  method: "get",
  alias: "getProtocolDetail",
  path: "/api/Protocol/:id",
  response: protocolItemSchema
})

const ProtocolApi = makeApi([
  getAllProtocolTemplateEndPoint,
  bindProtocolAndStudyEndPoint,
  getProtocolDetailsEndpoint,
])

export const protocolApiClient = new Zodios(ProtocolApi)