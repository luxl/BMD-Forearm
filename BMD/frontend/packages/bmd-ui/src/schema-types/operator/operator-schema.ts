import { luxonDate } from "@schema/custom-schema"
import { DateTime } from "luxon"
import { z } from "zod"

export const operatorItemSchema = z.object({
  id: z.string().uuid(),
  workId: z.string().nullable(),
  name: z.string().nullable(),
  activeState: z.boolean(),
  department: z.string().nullable(),
  detail: z.string().nullable(),
  registeredAt: luxonDate.nullish(),
})
export type OperatorItem = z.infer<typeof operatorItemSchema>
export const operatorListSchema = z.array(operatorItemSchema)