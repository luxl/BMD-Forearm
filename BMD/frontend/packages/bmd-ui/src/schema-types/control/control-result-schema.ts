import { luxonDate } from "@schema/custom-schema"
import { z } from "zod"

export const ControlResultStatusEnum = z.enum(["normal", "error", "warning"])

export type ControlResultStatus = z.infer<typeof ControlResultStatusEnum>

export const ControlResultSchema = z.object({
  status: ControlResultStatusEnum,
  time: luxonDate.nullable(),
  ControlDate: luxonDate.nullable(),
  bmd: z.number().nullable(),
  deviation: z.number()
})

export type ControlResult = z.infer<typeof ControlResultSchema>
