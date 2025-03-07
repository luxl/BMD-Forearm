import { z } from "zod"
import { luxonDate } from "../custom-schema"

export const Sex = z.enum(["Male", "Female", "Other"])
export type Sex = z.infer<typeof Sex>
export const Race = z.enum(["White", "Yellow", "Black"])
export type Race = z.infer<typeof Race>

const riskFactorSchema = z
  .object({
    id: z.string().uuid().nullable(),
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
  })
  .nullable()

export type RiskFactor = z.infer<typeof riskFactorSchema>

export const patientItemSchema = z.object({
  id: z.string().uuid(),
  externalId: z.string().nullable(),
  name: z.string().nullable(),
  birthday: luxonDate.nullable(),
  currentSex: Sex,
  currentHeight: z.number().nullable(),
  currentWeight: z.number().nullable(),
  inspectTime: luxonDate.nullable(),
  race: Race,
  contactPhoneNumber: z.string().nullable(),
  address: z.string().nullable(),
  registerTime: luxonDate.nullable(),
  updateTime: luxonDate.nullable(),
  riskFactor: riskFactorSchema,
  studies: z
    .array(
      z.object({
        createdAt: luxonDate,
      }),
    )
    .nullable(),
})

export type PatientStudyItem = z.infer<typeof patientItemSchema>

export const HisQueryStateSchema = z.enum(["Finding", "Error", "Successful"])

export const HisPatientQueryingSchema = z.object({
  Kind: HisQueryStateSchema.extract(["Finding"]),
})

export const HisPatientQueryErrSchema = z.object({
  Kind: HisQueryStateSchema.extract(["Error"]),
  Error: z.object({
    ErrorCode: z.string(),
    ErrorMsg: z.string().nullable(),
  }),
})

// export const patientHisItemSchema = z.object({
//   id: z.string().uuid().nullable(),
//   externalId: z.string(),
//   name: z.string().nullable(),
//   birthday: luxonDate.nullable(),
//   currentSex: Sex.nullable(),
//   currentHeight: z.number().nullable(),
//   currentWeight: z.number().nullable(),
//   inspectTime: luxonDate.nullable(),
//   race: Race.nullable(),
//   contactPhoneNumber: z.string().nullable(),
//   address: z.string().nullable(),
//   riskFactor: riskFactorSchema.nullable(),
// })
// export type PatientHisItem = z.infer<typeof patientHisItemSchema>

const hisRiskFactorSchema = z
  .object({
    Id: z.string().uuid().nullish(),
    ReportDate: luxonDate.nullable(),
    LumbarSpineFracture: z.boolean().nullish(),
    HipJointFracture: z.boolean().nullish(),
    ForearmFracture: z.boolean().nullish(),
    ExcessiveSmoking: z.boolean().nullish(),
    ChronicAlcoholism: z.boolean().nullish(),
    FrequentCarbonatedDrinks: z.boolean().nullish(),
    OftenStayUpLate: z.boolean().nullish(),
    MenopausalWomen: z.boolean().nullish(),
    ExerciseRegularly: z.boolean().nullish(),
    LongTermCoffeeIntake: z.boolean().nullish(),
    UseHormoneDrugs: z.boolean().nullish(),
  })
  .nullable()
export const HisPatientQueryOkSchema = z.object({
  Kind: HisQueryStateSchema.extract(["Successful"]),
  Id: z.string().uuid().nullable(),
  ExternalId: z.string(),
  Name: z.string().nullable(),
  Birthday: z.date().nullable(),
  CurrentSex: Sex.nullable(),
  CurrentHeight: z.number().nullable(),
  CurrentWeight: z.number().nullable(),
  InspectTime: luxonDate.nullable(),
  Race: Race.nullable(),
  ContactPhoneNumber: z.string().nullable(),
  Address: z.string().nullable(),
  RiskFactor: hisRiskFactorSchema.nullable(),
})

export type HisPatientQueryOk = z.infer<typeof HisPatientQueryOkSchema>

export const HisPatientInfoSchema = z.discriminatedUnion("Kind", [
  HisPatientQueryingSchema,
  HisPatientQueryErrSchema,
  HisPatientQueryOkSchema,
])

export type HisPatientInfo = z.infer<typeof HisPatientInfoSchema>

const riskFactorItemSchema = z.enum([
  "lumbarSpineFracture",
  "hipJointFracture",
  "forearmFracture",
  "excessiveSmoking",
  "chronicAlcoholism",
  "frequentCarbonatedDrinks",
  "oftenStayUpLate",
  "menopausalWomen",
  "exerciseRegularly",
  "longTermCoffeeIntake",
  "useHormoneDrugs",
])
export type RiskFactorItem = z.infer<typeof riskFactorItemSchema>

export const riskFactorItemMap: Record<RiskFactorItem, string> = {
  lumbarSpineFracture: "腰椎",
  hipJointFracture: "髋关节",
  forearmFracture: "前臂",
  excessiveSmoking: "超量吸烟(超过20支/天)",
  chronicAlcoholism: "长期酗酒",
  frequentCarbonatedDrinks: "经常喝碳酸饮料",
  oftenStayUpLate: "经常熬夜",
  menopausalWomen: "绝经期女性",
  exerciseRegularly: "经常锻炼身体",
  longTermCoffeeIntake: "长期大量摄入咖啡",
  useHormoneDrugs: "使用激素类药物",
}

export const PatientFilterResponseSchema = z.object({
  totalPage: z.number(),
  totalCount: z.number(),
  value: z.array(patientItemSchema),
})
export type PatientFilterResponse = z.infer<typeof PatientFilterResponseSchema>

export const SelectedPatientStudySchema = z.object({
  patient_id: z.string().uuid().nullable(),
  study_id: z.string().uuid().nullable(),
  protocol_id: z.string().uuid().nullable(),
  isAnalysed: z.boolean().nullable(),
})
export type SelectedPatientStudy = z.infer<typeof SelectedPatientStudySchema>
