import { luxonDate } from "@schema/custom-schema"
import { z } from "zod"

export const QaResultStatusEnum = z.enum(["normal", "error", "warning"])

export type QaResultStatus = z.infer<typeof QaResultStatusEnum>

export const QaResultSchema = z.object({
  status: QaResultStatusEnum,
  time: luxonDate.nullable(),
  controlDate: luxonDate.nullable(),
  bmd: z.number().nullable(),
  deviation: z.number()
})

export type QaResult = z.infer<typeof QaResultSchema>
