import { z } from "zod"
import { luxonDate } from "../custom-schema"
import { Sex } from "@schema/patient/patient-item-schema"

export const StudyProtocolScanSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  type: z.string().nullable(),
  result: z
    .object({
      rawDataBlobId: z.string().uuid(),
      highEnergyImage: z.string().uuid().nullable(),
      lowEnergyImage: z.string().uuid().nullable(),
    })
    .nullable(),
})

export type StudyProtocolScan = z.infer<typeof StudyProtocolScanSchema>

export const StudyProtocolItemSchema = z.object({
  protocolId: z.string().uuid(),
  protocolName: z.string(),
  scans: z.array(StudyProtocolScanSchema).nullable(),
})
export type StudyProtocolItem = z.infer<typeof StudyProtocolItemSchema>

export const studyItemSchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  patientSex: Sex,
  patientAge: z.number().nullable(),
  patientHeight: z.number().nullable(),
  patientWeight: z.number().nullable(),
  patientArmLength: z.number().nullable(),
  operatorId: z.string().uuid(),
  requestingDoctorId: z.string().uuid().nullable(),
  requestingDepartmentId: z.string().uuid().nullable(),
  riskFactorId: z.string().uuid().nullable(),
  createdAt: luxonDate.nullable(),
  protocols: z.array(StudyProtocolItemSchema).nullable(),
  isAnalysed: z.boolean(),
})

export type StudyItem = z.infer<typeof studyItemSchema>

export const StudyResponseSchema = z.object({
  totalPage: z.number(),
  totalCount: z.number(),
  value: z.array(studyItemSchema),
})
export type StudyResponse = z.infer<typeof StudyResponseSchema>

export const studyImageSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  scanType: z.string().nullable(),
  result: z.object({
    rawDataBlobId: z.string().uuid(),
    highEnergyImage: z.string().uuid().nullable(),
    lowEnergyImage: z.string().uuid().nullable(),
  }),
})
export type StudyImage = z.infer<typeof studyImageSchema>

export const studyImagesSchema = z.array(studyImageSchema)
export type StudyImages = z.infer<typeof studyImagesSchema>
