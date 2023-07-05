import { luxonDate } from "@schema/custom-schema"
import { DateTime } from "luxon"
import { z } from "zod"

export const scanModeSchema = z.object({
  id: z.string().uuid(),
  tubeVoltageKv: z.number(),
  tubeCurrentMa: z.number(),
  name: z.string().nullable(),
  description: z.string().nullable()
})
export type ScanMode = z.infer<typeof scanModeSchema>

export const ProcessSchema = z.object({
  startProsition: z.number(),
  actualScanLength: z.number().nullable(),
  resultCode: z.number().nullable(),
  createdAt: luxonDate.nullable(),
  startTime: luxonDate.nullable(),
  endTime: luxonDate.nullable(),
  updateTime: luxonDate.nullable(),
  status: z.string().nullable(),
  description: z.string().nullable(),
})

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
  }).nullable(),
  process: ProcessSchema.nullable()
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
