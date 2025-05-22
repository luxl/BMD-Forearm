import { ProtocolTypeEnum } from "@atoms/study/protocol-scan-atom"
import { z } from "zod"
import { luxonDate } from "../custom-schema"
import { flat } from "@mobily/ts-belt/dist/types/Array"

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

export const CameraSettingSingleParamsSchema = z.object({
  isEnabled: z.boolean(),
  value: z.number(),
  flag: z.number(), // 0:无  1：自动 2：手动
  range: z.object({
    min: z.number(),
    max: z.number(),
    step: z.number(),
    default: z.number(),
    flag: z.number(),
  }).nullable(),
})

export type CameraSettingSingleParams = z.infer<typeof CameraSettingSingleParamsSchema>

export const CameraSettingParamsSchema = z.object({
  brightness: CameraSettingSingleParamsSchema,
  contrast: CameraSettingSingleParamsSchema,
  hue: CameraSettingSingleParamsSchema,
  saturation: CameraSettingSingleParamsSchema,
  sharpness: CameraSettingSingleParamsSchema,
  gamma: CameraSettingSingleParamsSchema,
  whiteBalance: CameraSettingSingleParamsSchema,
  backlightCompensation: CameraSettingSingleParamsSchema,
  gain: CameraSettingSingleParamsSchema,
  exposure: CameraSettingSingleParamsSchema,
  zoom: CameraSettingSingleParamsSchema,
  iris: CameraSettingSingleParamsSchema,
  focus: CameraSettingSingleParamsSchema,
})
export type CameraSettingParams = z.infer<typeof CameraSettingParamsSchema>

export const CameraParamsTypeEnum = z.enum([
  "Brightness",//亮度
  "Contrast",//对比度
  "Hue",//色调
  "Saturation",//饱和度
  "Sharpness",  // 清晰度
  "Gamma",       // 伽马
  "WhiteBalance", // 白平衡
  "BacklightCompensation", // 逆光对比
  "Gain", // 增益
  "Exposure", // 曝光
  "Zoom", // 变焦
  "Iris", // 光圈
  "Focus", // 焦距
])

export type CameraParamsType = z.infer<typeof CameraParamsTypeEnum>

export const CameraParamsTypeSmallHumpEnum = z.enum([
  "brightness",//亮度
  "contrast",//对比度
  "hue",//色调
  "saturation",//饱和度
  "sharpness",  // 清晰度
  "gamma",       // 伽马
  "whiteBalance", // 白平衡
  "backlightCompensation", // 逆光对比
  "gain", // 增益
  "exposure", // 曝光
  "zoom", // 变焦
  "iris", // 光圈
  "focus", // 焦距
])

export type CameraParamsTypeSmallHump = z.infer<typeof CameraParamsTypeSmallHumpEnum>

export const CameraParamsTypeMap: Record<CameraParamsTypeSmallHump, string> = {
  brightness: "亮度",
  contrast: "对比度",
  hue: "色调",
  saturation: "饱和度",
  sharpness: "清晰度",
  gamma: "伽马",
  whiteBalance: "白平衡",
  backlightCompensation: "逆光对比",
  gain: "增益",
  exposure: "曝光",
  zoom: "变焦",
  iris: "光圈",
  focus: "焦距",
}

export const CameraParamsTypeSwitch: Record<CameraParamsTypeSmallHump, CameraParamsType> = {
  brightness: "Brightness",
  contrast: "Contrast",
  hue: "Hue",
  saturation: "Saturation",
  sharpness: "Sharpness",
  gamma: "Gamma",
  whiteBalance: "WhiteBalance",
  backlightCompensation: "BacklightCompensation",
  gain: "Gain",
  exposure: "Exposure",
  zoom: "Zoom",
  iris: "Iris",
  focus: "Focus",
}