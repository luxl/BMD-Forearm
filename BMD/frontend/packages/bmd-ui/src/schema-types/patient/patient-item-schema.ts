import { z } from "zod";
import { luxonDate } from "../custom-schema";

export const Sex = z.enum(["Male", "Female", "Other"])
export type Sex = z.infer<typeof Sex>
export const Race = z.enum(["White", "Yellow", "Black"])
export type Race = z.infer<typeof Race>

const riskFactorSchema = z.object({
  id: z.string().uuid(),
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
}).nullable()
export const patientItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  currentSex: Sex,
  birthday: luxonDate,
  race: Race,
  contactPhoneNumber: z.string().nullable(),
  address: z.string().nullable(),
  registerTime: luxonDate.nullable(),
  riskFactor: riskFactorSchema
})

export type PatientStudyItem = z.infer<typeof patientItemSchema>

export const PatientFilterResponseSchema = z.object({
  totalPage: z.number(),
  value: z.array(patientItemSchema)
})
export type PatientFilterResponse = z.infer<typeof PatientFilterResponseSchema>

export const SelectedPatientStudySchema = z.object({
  patient_id: z.string().uuid(),
  study_id: z.string().uuid().nullable(),
})
export type SelectedPatientStudy = z.infer<typeof SelectedPatientStudySchema>

export const registerPatientItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  currentSex: Sex,
  currentHeight: z.number().nullable(),
  currentWeight: z.number().nullable(),
  birthday: luxonDate.nullable(),
  race: Race,
  contactPhoneNumber: z.number().nullable(),
  address: z.string().nullable(),
  registerTime: luxonDate.nullable(),
  riskFactor: riskFactorSchema
})
export type RegisterPatientItem = z.infer<typeof registerPatientItemSchema>

