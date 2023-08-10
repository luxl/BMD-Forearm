import { luxonDate } from "@schema/custom-schema";
import { DateTime } from "luxon";
import { z } from "zod";

export const PatientStudyFilterSchema = z.object({
  key_word: z.string().nullable(),
  key_type: z.string().nullable(),
  advanced_filter: z.object({
    type: z.string().nullable(),
    start_date: luxonDate.optional(),
    end_date: luxonDate.optional(),
  }).nullable().optional(),
  current_page: z.number().positive().int(),
  page_size: z.number().positive().int(),
  order: z.object({
    name: z.string(),
    sort: z.enum(["desc", "asc", "default"])
  }).nullable()
})

export type PatientStudyFilter = z.infer<typeof PatientStudyFilterSchema>

export const PatientTablePaginationInfoSchema = z.object(
  {
    current_page: z.number().nonnegative().int(),
    page_size: z.number().nonnegative().int(),
  }
)

export type PatientTablePaginationInfo = z.infer<typeof PatientTablePaginationInfoSchema>