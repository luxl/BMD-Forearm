import { z } from "zod"
import { scanItemSchema } from "./scan-schema"

const scanStatusSchema = z.enum(["locating", "scanning", "scan-paused", "succeed", "failed"])
export type scanStatus = z.infer<typeof scanStatusSchema>

export const protocolItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scans: z.array(z.object({
    index: z.number(),
    scan: scanItemSchema
  }))
})
export type ProtocolItem = z.infer<typeof protocolItemSchema>

export const protocolTemplateSchema = z.array(protocolItemSchema)
export type protocolTemplate = z.infer<typeof protocolTemplateSchema>

export const addStudyInspectRequestBodySchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  operatorId: z.string().uuid(),
})
export const bindProtocolAndStudyRequestBodySchema = z.object({
  id: z.string().uuid(),
  protocolId: z.string().uuid(),
})

