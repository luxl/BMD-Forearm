import { z } from "zod"

export const TenYearFractureRequestSchema = z.object({})

export const FractureResultSchema = z.object({
  majorOsteoporotic: z.number(),
  hipFracture: z.number(),
})
