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

export const BmdImageSchema = z.object({
  imageMeta: z.object({
    image: z.object({
      id: z.string().uuid(),
      dataType: z.string()
    }),
    affine: z.object({
      id: z.string().uuid(),
      m11: z.number(),
      m12: z.number(),
      m13: z.number(),
      m14: z.number(),
      m21: z.number(),
      m22: z.number(),
      m23: z.number(),
      m24: z.number(),
      m31: z.number(),
      m32: z.number(),
      m33: z.number(),
      m34: z.number(),
      m41: z.number(),
      m42: z.number(),
      m43: z.number(),
      m44: z.number()
    }),
    shape: z.object({
      id: z.string().uuid(),
      x: z.number(),
      y: z.number(),
      z: z.number()
    })
  }),
  imageData: z.array(z.number())
})

export const DoubleEnergyImageSchema = z.object({
  scanId: z.string().uuid(),
  highEnergyImage: BmdImageSchema,
  lowEnergyImage: BmdImageSchema
})