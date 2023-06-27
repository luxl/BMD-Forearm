import { z } from "zod"

export const operatorItemSchema = z.object({
  id: z.string().uuid(),
  workId: z.string().nullable(),
  name: z.string().nullable(),
  detail: z.string().nullable(),
})
export type OperatorItem = z.infer<typeof operatorItemSchema>
export const operatorListSchema = z.array(operatorItemSchema)