import { ProtocolTypeEnum } from "@atoms/study/protocol-scan-atom"
import { z } from "zod"
import { luxonDate } from "../custom-schema"

export const ProtocolTemplatesSettingSchema = z.object({
  protocol: z.object({
    id: z.string().uuid(),
    name: z.string().nullable(),
    description: z.string().nullable(),
  }),
  isDisplayable: z.boolean(),
})
export type ProtocolTemplatesSetting = z.infer<
  typeof ProtocolTemplatesSettingSchema
>

export const FunctionSchema = z.object({
  protocolTemplatesSetting: z.array(ProtocolTemplatesSettingSchema),
  analyzeSetting: z.object({
    id: z.string().uuid(),
    ahaResult: z.boolean(),
    orthopedicHipEnhancementAnalysis: z.boolean(),
    bodyCompositionImaging: z.boolean(),
    raceDataset: z.string(),
  }),
  reportSetting: z.object({
    id: z.string().uuid(),
    savePath: z.string().nullable(),
  }),
})

export type Function = z.infer<typeof FunctionSchema>

export const SettingTemplateSchema = z.object({
  protocol: z.object({
    id: z.string().uuid(),
    name: z.string().nullable(),
    description: z.string().nullable(),
  }),
  templateScans: z
    .array(
      z.object({
        index: z.number(),
        scan: ProtocolTypeEnum,
      }),
    )
    .nullable(),
  createdAt: luxonDate,
  reportTemplate: z.string().nullable(),
})
export type SettingTemplate = z.infer<typeof SettingTemplateSchema>

export const ReportTemplateSchema = z.object({
  hospital_name: z.string(),
  report_name: z.string(),
  is_original: z.boolean(),
  patient_detail: z.object({
    id: z.boolean(),
    name: z.boolean(),
    sex: z.boolean(),
    race: z.boolean(),
    age: z.boolean(),
    birthday: z.boolean(),
    check_parts: z.boolean(),
    risk_factors: z.boolean(),
  }),
  reports: z.array(
    z.object({
      type: ProtocolTypeEnum,
      image: z.boolean(),
      echarts: z.boolean(),
      result_table: z.boolean(),
    }),
  ),
  images: z.boolean(),
  echarts: z.boolean(),
  remark: z.boolean(),
  remarkDesc: z.string(),
})

export type ReportTemplate = z.infer<typeof ReportTemplateSchema>

export const SettingOtherSchema = z.object({
  systemParameters: z.object({
    productSerialNumber: z.string().nullable(),
    hospitalName: z.string().nullable(),
    autoQaReportPrint: z.boolean(),
    autoQaLogSave: z.boolean(),
    qaLogSavePath: z.string().nullable(),
  }),
  hisSettings: z.object({
    connectionString: z.string().nullable(),
  }),
  dicomSettings: z.object({
    dicomSavePath: z.string().nullable(),
    serverAETitle: z.string().nullable(),
    serverName: z.string().nullable(),
    port: z.number().nullable(),
    host: z.string().nullable(),
    clientAETitle: z.string().nullable(),
    clientName: z.string().nullable(),
  }),
})

export const SettingInfoSchema = z.object({
  manufacturer: z.string().nullable(),
  deviceName: z.string().nullable(),
  deviceModelNumber: z.string().nullable(),
  systemVersion: z.string().nullable(),
  productSerialNumber: z.string().nullable(),
  productUniqueNumber: z.string().nullable(),
  systemActivationSecureTimeRecord: z.string().nullable(),
  activationCode: z.string().nullable(),
})
export type SettingOther = z.infer<typeof SettingOtherSchema>

export const FunctionalSettingsSchema = z.object({
  functionalSettings: z.object({
    enforceQaDaily: z.boolean(),
  }),
})

export type FunctionalSettings = z.infer<typeof FunctionalSettingsSchema>
