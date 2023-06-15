import { z } from "zod";
import { luxonDate } from "../custom-schema";


export const patientStudyItemSchema = z.object({
  study_id: z.string().uuid(),
  patient_id: z.string().uuid(),
  external_id: z.string(),
  is_anonymous: z.boolean(),
  patient_name: z.string(),
  patient_sex: z.string(),
  patient_birthday: luxonDate,
  patient_height: z.number().nonnegative(),
  patient_weight: z.number().nonnegative(),
  study_start_time: luxonDate.nullable(),
})
export type PatientStudyItem = z.infer<typeof patientStudyItemSchema>

export const PatientStudyFilterResponseSchema = z.object({
  total_page: z.number(),
  list_items: z.array(patientStudyItemSchema)
})
export type PatientStudyFilterResponse = z.infer<typeof PatientStudyFilterResponseSchema>