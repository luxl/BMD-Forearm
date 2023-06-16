import { z } from "zod";
import { luxonDate } from "../custom-schema";

export type Sex = "Male" | "Female" | "other"
const riskFactorSchema = z.array(z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  currentSex: z.string(),
  reportDate: luxonDate.nullable(),
  lumbarSpineFracture: z.boolean(),
  hipJointFracture: z.boolean(),
  forearmFracture: z.boolean(),
  excessiveSmoking: z.boolean(),
  chronicAlcoholism: z.boolean(),
  frequentCarbonatedDrinks: z.boolean(),
  oftenStayUpLate: z.boolean(),
  menopausalWomen: z.boolean(),
  exerciseRegularly: z.boolean(),
  longTermCoffeeIntake: z.boolean(),
  useHormoneDrugs: z.boolean(),
}))
export const patientItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  birthday: luxonDate,
  race: z.string(),
  contactPhoneNumber: z.string().nullable(),
  address: z.string().nullable(),
  registerTime: luxonDate.nullable(),
  riskFactor: riskFactorSchema
})
export type PatientStudyItem = z.infer<typeof patientItemSchema>

export const PatientFilterResponseSchema = z.object({
  total_page: z.number(),
  list_items: z.array(patientItemSchema)
})
export type PatientFilterResponse = z.infer<typeof PatientFilterResponseSchema>