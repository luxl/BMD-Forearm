import { z } from "zod"
import { luxonDate } from "../custom-schema"

export const Sex = z.enum(["Male", "Female", "Other"])
export type Sex = z.infer<typeof Sex>
export const Race = z.enum(["White", "Yellow", "Black"])
export type Race = z.infer<typeof Race>

export const RiskFactorKindEnum = z.enum(["DbRiskFactorsV1"])

export const DbRiskFactorsV1Schema = z.object({
  Kind: RiskFactorKindEnum.extract(["DbRiskFactorsV1"]),
  chronicAlcoholism: z.boolean().nullish(), //酒
  parentFracturedHip: z.boolean().nullish(), // 家族病史，父母髋部骨折
  glucocorticoids: z.boolean().nullish(), //糖皮质激素
  previousFracture: z.boolean().nullish(), //骨折史
  secondaryOsteoporosis: z.boolean().nullish(), //继发性骨质疏松
  rheumatoidArthritis: z.boolean().nullish(), //风湿性关节炎
  currentSmoking: z.boolean().nullish(), //吸烟者
})

const riskFactorSchema = z.discriminatedUnion("Kind", [DbRiskFactorsV1Schema])

export type RiskFactors = z.infer<typeof riskFactorSchema>

const riskFactorsSchema = z
  .object({
    id: z.string().uuid().nullable(),
    reportDate: luxonDate.nullable(),
    riskFactors: riskFactorSchema,
  })
  .nullable()

export type RiskFactor = z.infer<typeof riskFactorsSchema>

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
  riskFactor: riskFactorsSchema,
  currentArmLength: z.number().nullable(),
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
    id: z.string().uuid().nullable(),
    reportDate: luxonDate.nullable(),
    riskFactors: z
      .object({
        Kind: RiskFactorKindEnum.extract(["DbRiskFactorsV1"]),
        chronicAlcoholism: z.boolean().nullish(), //酒
        parentFracturedHip: z.boolean().nullish(), // 家族病史，父母髋部骨折
        glucocorticoids: z.boolean().nullish(), //糖皮质激素
        previousFracture: z.boolean().nullish(), //骨折史
        secondaryOsteoporosis: z.boolean().nullish(), //继发性骨质疏松
        rheumatoidArthritis: z.boolean().nullish(), //风湿性关节炎
        currentSmoking: z.boolean().nullish(), //吸烟者
      })
      .nullish(),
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
  "chronicAlcoholism",
  "parentFracturedHip",
  "glucocorticoids", //糖皮质激素
  "previousFracture", //骨折史
  "secondaryOsteoporosis", //继发性骨质疏松
  "rheumatoidArthritis", //风湿性关节炎
  "currentSmoking", //吸烟者
])
export type RiskFactorItem = z.infer<typeof riskFactorItemSchema>

export const riskFactorItemMap: Record<RiskFactorItem, string> = {
  chronicAlcoholism: "酒(每天30毫升纯酒精以上)",
  parentFracturedHip: "家族病史(父母髋部骨折)",
  glucocorticoids: "糖皮质激素(慢性)",
  previousFracture: "骨折史(成人)",
  secondaryOsteoporosis: "继发性骨质疏松",
  rheumatoidArthritis: "风湿性关节炎",
  currentSmoking: "吸烟者(目前吸烟者)",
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
