import { z } from "zod"

const scanStatusSchema = z.enum(["locating", "scanning", "scan-paused", "succeed", "failed"])
export type scanStatus = z.infer<typeof scanStatusSchema>

export const scanItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scanType: z.string().nullable(),
  scanLengthMm: z.number(),
  scanWidthMm: z.number(),
  tubeVoltageKv: z.number(),
  tubeCurrentMa: z.number(),
  result: z.object({
    rawDataBlobId: z.string().uuid(),
    image3DId: z.string().uuid(),
  }).nullable()
}).nullable()
export type ScanItem = z.infer<typeof scanItemSchema>

export const protocolItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  scans: z.array(z.object({
    index: z.number(),
    scan: scanItemSchema
  })).nullable()
})
export type ProtocolItem = z.infer<typeof protocolItemSchema>

export const protocolTemplateSchema = z.array(protocolItemSchema)
export type protocolTemplate = z.infer<typeof protocolTemplateSchema>

export const addStudyInspectRequestBodySchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  operatorId: z.string().uuid(),
})
export const bindProtocolAndStudyRequestBodySchema = z.object({
  id: z.string().uuid(),
  protocolId: z.string().uuid(),
})

export const ScanType = {
  LateralSpine: "LateralSpine",
  OrthopedicKnee: "OrthopedicKnee",
  RightFemur: "RightFemur",
  FullBody: "FullBody",
  SmallAnimal: "SmallAnimal",
  Forearm: "Forearm",
  Kid: "Kid",
  LeftFemur: "LeftFemur",
  BiFemur: "BiFemur",
  Hand: "Hand",
  OrthopedicHip: "OrthopedicHip",
  OrthostaticSpine: "OrthostaticSpine",
  AtypicalFemurFracture: "AtypicalFemurFracture",
}
export const ScanTypeZh = {
  [ScanType.LateralSpine]: "侧位脊柱",
  [ScanType.OrthopedicKnee]: "矫形膝",
  [ScanType.RightFemur]: "右侧股骨",
  [ScanType.FullBody]: "全身",
  [ScanType.SmallAnimal]: "小动物",
  [ScanType.Forearm]: "前臂",
  [ScanType.Kid]: "儿童",
  [ScanType.LeftFemur]: "左侧股骨",
  [ScanType.BiFemur]: "双股骨",
  [ScanType.Hand]: "手",
  [ScanType.OrthopedicHip]: "矫形髓",
  [ScanType.OrthostaticSpine]: "正位脊柱",
  [ScanType.AtypicalFemurFracture]: "非典型股骨骨折",
}