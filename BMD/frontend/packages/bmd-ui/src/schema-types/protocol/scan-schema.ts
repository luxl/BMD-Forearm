import { z } from "zod"

export const scanItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scanType: z.string().nullable(),
  scanLengthMm: z.number(),
  scanWidthMm: z.number(),
  tubeVoltageKv: z.number(),
  tubeCurrentMa: z.number(),
  scanParamTemplateName: z.string().nullable(),
  result: z.object({
    rawDataBlobId: z.string().uuid(),
    image3DId: z.string().uuid(),
  }).nullable()
})
export type ScanItem = z.infer<typeof scanItemSchema>

export const setScanItemSchema = scanItemSchema.omit({ result: true })
