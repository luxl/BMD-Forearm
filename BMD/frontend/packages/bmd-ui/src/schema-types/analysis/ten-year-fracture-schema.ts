import { z } from "zod"

const RiskFactors = z.object({
  PreviousFracture: z.boolean(),
  ParentFracturedHip: z.boolean(),
  CurrentSmoking: z.boolean(),
  ChronicAlcoholism: z.boolean(),
  Glucocorticoids: z.boolean(),
  RheumatoidArthritis: z.boolean(),
  SecondaryOsteoporosis: z.boolean(),
})

const NOF_ISCD = z.object({
  InTreatment: z.boolean(),
  IsFracture: z.boolean(),
})

const FemoralNeck = z.object({
  BMD: z.number(),
  BMC: z.number(),
  Area: z.number(),
  Tvalue: z.number().nullable(),
  Zvalue: z.number().nullable(),
})

const Patient = z.object({
  Sex: z.string(),
  Age: z.number(),
  Weight: z.number().nullable(),
  Height: z.number().nullable(),
  Race: z.string(),
  Country: z.string(),
})

export const TenYearFractureRequestSchema = z.object({
  RiskFactors: RiskFactors,
  NOF_ISCD: NOF_ISCD,
  FemoralNeck: FemoralNeck,
  FRAX: z.string(),
  Patient: Patient,
})

export const FractureResultSchema = z.object({
  majorOsteoporotic: z.number(),
  hipFracture: z.number(),
})

export type FractureResult = z.infer<typeof FractureResultSchema>