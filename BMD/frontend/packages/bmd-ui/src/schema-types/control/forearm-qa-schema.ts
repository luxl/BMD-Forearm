import { z } from "zod"
import { luxonDate } from "@schema/custom-schema"


export const LastQaResultSchema = z.object({
  qa: z.object({
    id: z.string(),
    state: z.enum(["Done", "Calc"]),
    startDate: luxonDate,
  }),
  result: z.object({
    id: z.string(),
    endDate: luxonDate,
    result_: z.string(),
  }),
  imageId: z.string().nullish(),
})

export type LastQaResult = z.infer<typeof LastQaResultSchema>