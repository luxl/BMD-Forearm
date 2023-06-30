import { z } from "zod"

export const scanModeSchema = z.object({
  id: z.string().uuid(),
  tubeVoltageKv: z.number(),
  tubeCurrentMa: z.number(),
  name: z.string().nullable(),
  description: z.string().nullable()
})
export type ScanMode = z.infer<typeof scanModeSchema>

export const scanItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scanType: z.string().nullable(),
  scanLengthMm: z.number(),
  scanWidthMm: z.number(),
  scanMode: scanModeSchema.nullable(),
  result: z.object({
    rawDataBlobId: z.string().uuid(),
    image3DId: z.string().uuid(),
  }).nullable()
})
export type ScanItem = z.infer<typeof scanItemSchema>

export const setScanItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scanType: z.string().nullable(),
  scanLengthMm: z.number(),
  scanWidthMm: z.number(),
  finalScanModeId: z.string().uuid()
})
