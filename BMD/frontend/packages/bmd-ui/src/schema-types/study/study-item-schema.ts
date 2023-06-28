import { z } from "zod";
import { luxonDate } from "../custom-schema";
import { Sex } from "@schema/patient/patient-item-schema";


export const studyItemSchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  patientSex: Sex,
  patientAge: z.number().nullable(),
  patientHight: z.number(),
  patientWeight: z.number().nullable(),
  operatorId: z.string().uuid(),
  requestingDoctorId: z.string().uuid().nullable(),
  requestingDepartmentId: z.string().uuid().nullable(),
  riskFactorId: z.string().uuid().nullable(),
  createdAt: luxonDate.nullable(),
  scanNames: z.array(z.string().nullable())
})

export type StudyItem = z.infer<typeof studyItemSchema>

export const StudyResponseSchema = z.object({
  totalPage: z.number(),
  value: z.array(studyItemSchema)
})
export type StudyResponse = z.infer<typeof StudyResponseSchema>