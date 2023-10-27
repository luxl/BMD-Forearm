import { z } from "zod"
import { luxonDate } from "../custom-schema"
import { Sex } from "@schema/patient/patient-item-schema"

export const ProtocolTemplatesSettingSchema = z.object({
  protocol: z.object({
    id: z.string().uuid(),
    name: z.string().nullable(),
    description: z.string().nullable(),
  }),
  isDisplayable: z.boolean()
})
export type ProtocolTemplatesSetting = z.infer<typeof ProtocolTemplatesSettingSchema>

export const FunctionSchema = z.object({
  protocolTemplatesSetting: z.array(ProtocolTemplatesSettingSchema),
  analyzeSetting: z.object({
    id: z.string().uuid(),
    ahaResult: z.boolean(),
    orthopedicHipEnhancementAnalysis: z.boolean(),
    bodyCompositionImaging: z.boolean()
  }),
  reportSetting: z.object({
    id: z.string().uuid(),
    savePath: z.string().nullable()
  })
})
export type Function = z.infer<typeof FunctionSchema>