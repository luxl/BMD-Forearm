import { z } from "zod"

const scanStatusSchema = z.enum(["locating", "scanning", "scan-paused", "succeed", "failed"])
export type scanStatus = z.infer<typeof scanStatusSchema>

export const scanItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scanType: z.string().nullable(),
  scanLengthMm: z.number(),
  scanWidthMm: z.number(),
  tubeVoltageKv: z.number(),
  tubeCurrentMa: z.number(),
  result: z.object({
    rawDataBlobId: z.string().uuid(),
    image3DId: z.string().uuid(),
  })
})
export type ScanItem = z.infer<typeof scanItemSchema>

export const protocolItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scans: z.array(z.object({
    index: z.number(),
    scan: scanItemSchema
  })).nullable()
})
export type ProtocolItem = z.infer<typeof protocolItemSchema>

export const addStudyInspectRequestBodySchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  operatorId: z.string().uuid(),
})
export const bindProtocolAndStudyRequestBodySchema = z.object({
  id: z.string().uuid(),
  protocolId: z.string().uuid(),
})