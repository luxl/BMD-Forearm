import { z } from "zod"
import { luxonDate } from "@schema/custom-schema"

export const QaTypeSchema = z.enum([
  "Base",
  "Machinery",
  "XRay",
  "Calibration",
  "Model",
])

export type QaType = z.infer<typeof QaTypeSchema>

export const _BaseResult = z.object({
  QaId: z.string().uuid(),
  Total: z.number(),
})

export const BaseSchema = z
  .object({
    Kind: QaTypeSchema.extract(["Base"]),
    DbCheckProgress: z.number(), //数据库确认
    ScannerCheckProgress: z.number(), //扫描仪自检
    QaModelCheckProgress: z.number(), //QA模块搜寻
  })
  .extend(_BaseResult.shape)

export type BaseProcess = z.infer<typeof BaseSchema>

export const MachinerySchema = z
  .object({
    Kind: QaTypeSchema.extract(["Machinery"]),
    StopXRayProgress: z.number(), //X线束停止
    XMoveProgress: z.number(), //横向距离
    YMoveProgress: z.number(), //纵向距离
  })
  .extend(_BaseResult.shape)

export type MachineryProcess = z.infer<typeof MachinerySchema>

export const XRaySchema = z
  .object({
    Kind: QaTypeSchema.extract(["XRay"]),
    TubeStateProgress: z.number(), //球管状态
    DetectorStateProgress: z.number(), //探测器状态
  })
  .extend(_BaseResult.shape)

export type XRayProcess = z.infer<typeof XRaySchema>

const CalcResult = z.object({
  BMD: z.number().or(z.nan()), // 骨密度
  BMC: z.number().or(z.nan()), // 骨矿含量
  Area: z.number().or(z.nan()), // 面积
})

export const QaCalibrationResultSchema = z.object({
  Type: z.string(),
  ID: z.string(),
  BoneDensity: z.object({
    High: CalcResult,
    Median: CalcResult,
    Low: CalcResult,
  }),
  TissuePercentage: z.object({
    Fat: z.number().or(z.nan()),
    Muscle: z.number().or(z.nan()),
    Tissue: z.number().or(z.nan()),
    Normal: z.number().or(z.nan()),
  }),
})

export type QaCalibrationResult = z.infer<typeof QaCalibrationResultSchema>

export const CalibrationSchema = z
  .object({
    Kind: QaTypeSchema.extract(["Calibration"]),
    HighBmdProgress: z.number(), //骨密度高
    MidBmdProgress: z.number(), //骨密度中
    LowBmdProgress: z.number(), //骨密度低
    TsuMusProgress: z.number(), // 组织肌肉比
    TsuProgress: z.number(), // 组织
    TsuFatProgress: z.number(), // 组织脂肪比
    TrendProgress: z.number(), // 趋势分析
    CalibrationResult: QaCalibrationResultSchema.optional().nullable(),
  })
  .extend(_BaseResult.shape)

export type CalibrationProcess = z.infer<typeof CalibrationSchema>

export const QaModelResultSchema = z.object({
  Result: QaCalibrationResultSchema,
  DoubleEnergyImage: z.any(),
  ImageMask: z.any(),
})

export const ModelSchema = z
  .object({
    Kind: QaTypeSchema.extract(["Model"]),
    BmdProgress: z.number(), //骨密度
    BmcProgress: z.number(), //骨矿含量
    AreaProgress: z.number(), //面积
    EdgeProgress: z.number(), //边缘检测
    ModelResult: QaModelResultSchema.nullable().optional(),
  })
  .extend(_BaseResult.shape)

export type ModelProcess = z.infer<typeof ModelSchema>

export const QaProgressSchema = z.discriminatedUnion("Kind", [
  BaseSchema,
  MachinerySchema,
  XRaySchema,
  CalibrationSchema,
  ModelSchema,
])

export type QaProgress = z.infer<typeof QaProgressSchema>

export const QaStateTypeSchema = z.enum([
  "WaitingStart",
  "DoingQa",
  "QaFailed",
  "QaSucceed",
])

const ShitQaProgressSchema = z
  .tuple([z.number(), QaProgressSchema])
  .transform((v) => v[1])
// .pipe(QaProgressSchema)

const BaseQaStateSchema = z.object({
  QaId: z.string(),
  QaProgress: ShitQaProgressSchema.nullable(),
})

export const WaitStartStateSchema = z
  .object({
    State: QaStateTypeSchema.extract(["WaitingStart"]),
  })
  .extend(BaseQaStateSchema.shape)

export const DoingQaStateSchema = z
  .object({
    State: QaStateTypeSchema.extract(["DoingQa"]),
  })
  .extend(BaseQaStateSchema.shape)

export const QaFailedStateSchema = z
  .object({
    State: QaStateTypeSchema.extract(["QaFailed"]),
    ErrMsg: z.string().nullable(),
  })
  .extend(BaseQaStateSchema.shape)

export type QaFailedState = z.infer<typeof QaFailedStateSchema>

export const QaSucceedStateSchema = z
  .object({
    State: QaStateTypeSchema.extract(["QaSucceed"]),
  })
  .extend(BaseQaStateSchema.shape)

export const QaStateSchema = z.discriminatedUnion("State", [
  WaitStartStateSchema,
  DoingQaStateSchema,
  QaFailedStateSchema,
  QaSucceedStateSchema,
])

export type QaState = z.infer<typeof QaStateSchema>

export const SingleTrendData = z.object({
  qaResult: QaCalibrationResultSchema,
  qaDate: luxonDate,
})

export type SingleTrendDataResult = z.infer<typeof SingleTrendData>

export const QaTrendDataSchema = z.object({
  trend: z.array(SingleTrendData),
})

export type QaTrendDataArray = z.infer<typeof QaTrendDataSchema>

export const MeasurementStateSchema = z.enum(["Ok", "Error",])

export const MeasurementResultOkSchema = z.object({
  Kind: MeasurementStateSchema.extract(["Ok"]),
  Result: z.string()
})

export const MeasurementResultErrSchema = z.object({
  Kind: MeasurementStateSchema.extract(["Error"]),
  Message: z.string(),
})

export const MeasurementResultSchema = z.discriminatedUnion("Kind", [
  MeasurementResultOkSchema,
  MeasurementResultErrSchema,
])

export type MeasurementResult = z.infer<typeof MeasurementResultSchema>