import { luxonDate } from "@schema/custom-schema"
import { DateTime } from "luxon"
import { z } from "zod"

export const scanModeSchema = z.object({
  id: z.string().uuid(),
  tubeVoltageKv: z.number(),
  tubeCurrentMa: z.number(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scanSpeedMmPerSec: z.number(),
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
  tableStartPosition: z.number(),
  armStartPosition: z.number(),
  result: z
    .object({
      rawDataBlobId: z.string().uuid(),
      highEnergyImage: z.string().uuid().nullable(),
      lowEnergyImage: z.string().uuid().nullable(),
    })
    .nullable(),
  process: ProcessSchema.nullable(),
})
export type ScanItem = z.infer<typeof scanItemSchema>

export const setScanItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scanType: z.string().nullable(),
  scanLengthMm: z.number(),
  scanWidthMm: z.number(),
  finalScanModeId: z.string().uuid(),
})

// export const BmdImageSchema = z.object({
//   ImageMeta: z.object({
//     Image: z.object({
//       Id: z.string().uuid(),
//       DataType: z.string(),
//     }),
//     Affine: z.object({
//       Id: z.string().uuid(),
//       M11: z.number(),
//       M12: z.number(),
//       M13: z.number(),
//       M14: z.number(),
//       M21: z.number(),
//       M22: z.number(),
//       M23: z.number(),
//       M24: z.number(),
//       M31: z.number(),
//       M32: z.number(),
//       M33: z.number(),
//       M34: z.number(),
//       M41: z.number(),
//       M42: z.number(),
//       M43: z.number(),
//       M44: z.number(),
//     }),
//     Shape: z.object({
//       Id: z.string().uuid(),
//       X: z.number(),
//       Y: z.number(),
//       Z: z.number(),
//     }),
//   }),
//   ImageData: z.array(z.number()),
// })
//
// export const DoubleEnergyImageSchema = z.object({
//   ScanId: z.string().uuid(),
//   HighEnergyImage: BmdImageSchema,
//   LowEnergyImage: BmdImageSchema,
// })

// export type DoubleEnergyImage = z.infer<typeof DoubleEnergyImageSchema>

export type BmdImageMeta = {
  Image: {
    Id: string
    DataType: string
  }
  Affine: {
    Id: string
    M11: number
    M12: number
    M13: number
    M14: number
    M21: number
    M22: number
    M23: number
    M24: number
    M31: number
    M32: number
    M33: number
    M34: number
    M41: number
    M42: number
    M43: number
    M44: number
  }
  Shape: {
    Id: string
    X: number
    Y: number
    Z: number
  }
}

// do not use zod schema if it contains large array-buffer
export type BmdImage = {
  ImageMeta: BmdImageMeta
  ImageMinMax: { Min: number; Max: number }
  ImageData: ArrayBuffer
  Window: { WindowWidth: number; WindowLevel: number } | undefined
}

export type DoubleEnergyImage = {
  ScanId: string
  BmdImage?: BmdImage
  CompositionImage?: BmdImage
  High?: BmdImage
  Low?: BmdImage
}

export type FullBodyExtraPngImage = {
  BonePng: ArrayBuffer
  TissuePng: ArrayBuffer
  TsuPerFatPng: ArrayBuffer
  BoneTsuPng: ArrayBuffer
}

export const ScanResultSchema = z.object({
  ScanId: z.string().uuid(),
  Code: z.number(),
  Description: z.string(),
})

export const ServerScanStateSchema = z.object({
  ScanId: z.string().uuid(),
  State: z.enum([
    "idle",
    "starting",
    "start-failed",
    "scanning",
    "succeed",
    "failed",
  ]),
})

const TableMovingStateSchema = z.enum([
  "waiting-auto-position",
  "auto-positioning",
  "auto-position-done",
  "auto-position-failed",
  "resetting",
  "reset-done",
  "reset-failed",
])

export const ServerTableMovingStateSchema = z.object({
  ScanId: z.string(),
  State: TableMovingStateSchema,
})

export type TableMovingState = z.infer<typeof TableMovingStateSchema>
