import { z } from "zod";

export const ControlKindSchema = z.enum([
  "Base",
  "Machinery",
  "XRay",
  "Calibration",
  "Model"
])

export type ControlKind = z.infer<typeof ControlKindSchema>

export const _BaseResult = z.object({
  QaId: z.string().uuid(),
})

export const BaseSchema = z.object({
  Kind: ControlKindSchema.extract(["Base"]),
  DbCheckProgress: z.number(),//数据库确认
  ScannerCheckProgress: z.number(),//扫描仪自检
  QaModelCheckProgress: z.number(),//QA模块搜寻
}).extend(_BaseResult.shape)

export const MachinerySchema = z.object({
  Kind: ControlKindSchema.extract(["Machinery"]),
  StopXRayProgress: z.number(),//X线束停止
  XMoveProgress: z.number(),//横向距离
  YMoveProgress: z.number(),//纵向距离
}).extend(_BaseResult.shape)

export const XRaySchema = z.object({
  Kind: ControlKindSchema.extract(["XRay"]),
  TubeStateProgress: z.number(),//球管状态
  DetectorStateProgress: z.number(),//探测器状态
}).extend(_BaseResult.shape)

export const CalibrationSchema = z.object({
  Kind: ControlKindSchema.extract(["Calibration"]),
  HighBmdProgress: z.number(),//骨密度高
  MidBmdProgress: z.number(),//骨密度中
  LowBmdProgress: z.number(),//骨密度低
  TsuMusProgress: z.number(),// 组织肌肉比
  TsuProgress: z.number(), // 组织
  TsuFatProgress: z.number(),// 组织脂肪比
  TrendProgress: z.number(),// 趋势分析
}).extend(_BaseResult.shape)

export const ModelSchema = z.object({
  Kind: ControlKindSchema.extract(["Model"]),
  BmdProgress: z.number(),//骨密度
  BmcProgress: z.number(),//骨矿含量
  AreaProgress: z.number(),//面积
  EdgeProgress: z.number(),//边缘检测
}).extend(_BaseResult.shape)

export const ControlResultSchema = z.discriminatedUnion("Kind", [
  BaseSchema,
  MachinerySchema,
  XRaySchema,
  CalibrationSchema,
  ModelSchema,
])

export type ControlResult = z.infer<typeof ControlResultSchema>
