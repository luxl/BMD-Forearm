import { z } from "zod";

export const OperatorFilterSchema = z.object({
  workId: z.string().nullable(),
  name: z.string().nullable(),
  current_page: z.number().positive().int(),
  page_size: z.number().positive().int(),
  order: z.object({
    name: z.string(),
    sort: z.enum(["desc", "asc", "default"])
  }).nullable()
})

export type OperatorFilter = z.infer<typeof OperatorFilterSchema>