import { z } from "zod";
import { luxonDate } from "@schema/custom-schema";

export const PatientStudyFilterSchema = z.object({
  key_word: z.string().nullable(),
  key_type: z.string().nullable(),
  advanced_filter: z.object({
    start_date: luxonDate.nullable().optional(),
    end_date: luxonDate.nullable().optional(),
    patient_sex: z.string().nullable().optional(),
  }).nullable().optional(),
  current_page: z.number().positive().int(),
  page_size: z.number().positive().int(),
})

export type PatientStudyFilter = z.infer<typeof PatientStudyFilterSchema>

export const PatientTablePaginationInfoSchema = z.object(
  {
    current_page: z.number().nonnegative().int(),
    page_size: z.number().nonnegative().int(),
  }
)

export type PatientTablePaginationInfo = z.infer<typeof PatientTablePaginationInfoSchema>