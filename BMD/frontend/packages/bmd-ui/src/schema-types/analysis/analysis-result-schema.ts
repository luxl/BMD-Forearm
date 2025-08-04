import { z } from "zod"
import {
  StraightLine,
  WaterModelBoneDensity,
} from "@schema/analysis/analysis-roi-schema.ts"

export const ScanTypeSchema = z.enum([
  "AtypicalFemurFracture", //非典型股骨
  "FullBody", //全身
  "Kid", //儿童
  "LateralSpine", //侧位脊柱
  "LeftFemur", //左侧股骨
  "RightFemur", //右侧股骨
  "SmallAnimal", //小动物
  "OrthostaticSpine", //正位脊柱
  "LeftHand", //左手臂
  "RightHand", //右手臂
  "LeftForearm", //前臂分析
  "RightForearm", //前臂分析
  "LeftOrthopedicHip", //矫形髋
  "RightOrthopedicHip", //矫形髋
  "LeftOrthopedicKnee", //矫形膝
  "RightOrthopedicKnee", //矫形膝
  "WaterModel", //脊柱水膜
])
export type ScanType = z.infer<typeof ScanTypeSchema>

export enum ScanTypeMap {
  AtypicalFemurFracture = "非典型股骨",
  FullBody = "全身",
  Kid = "儿童",
  LateralSpine = "侧位脊柱",
  LeftFemur = "左侧股骨",
  OrthostaticSpine = "正位脊柱",
  RightFemur = "右侧股骨",
  SmallAnimal = "小动物",
  LeftForearm = "左前臂分析",
  RightForearm = "右前臂分析",
  LeftHand = "左手臂",
  RightHand = "右手臂",
  LeftOrthopedicHip = "左矫形髋",
  RightOrthopedicHip = "右矫形髋",
  LeftOrthopedicKnee = "左矫形膝",
  RightOrthopedicKnee = "右矫形膝",
  WaterModel = "脊柱水膜",
}

// 左侧股骨部位
const LeftFemurPositionTypeEnum = z.enum([
  "Neck",
  "UpNeck",
  "DownNeck",
  "Wards",
  "GreaterTrochanter",
  "FemoralShaft",
  "All",
])
export type LeftFemurPositionType = z.infer<typeof LeftFemurPositionTypeEnum>
export enum LeftFemurPositionTypeMap {
  "Neck" = "颈",
  "UpNeck" = "股骨颈上部",
  "DownNeck" = "股骨颈下部",
  "Wards" = "Wards三角",
  "GreaterTrochanter" = "大粗隆",
  "FemoralShaft" = "股骨干",
  "All" = "全部",
}

// 正位脊柱
const OrthostaticSpinePositionTypeEnum = z.enum([
  "L1",
  "L2",
  "L3",
  "L4",
  "L1L2",
  "L1L3",
  "L1L4",
  "L2L3",
  "L2L4",
  "L3L4",
])
export type OrthostaticSpinePositionType = z.infer<
  typeof OrthostaticSpinePositionTypeEnum
>
export enum OrthostaticSpinePositionTypeMap {
  "L1" = "腰椎1",
  "L2" = "腰椎2",
  "L3" = "腰椎3",
  "L4" = "腰椎4",
  "L1L2" = "L1L2",
  "L1L3" = "L1L3",
  "L1L4" = "L1L4",
  "L2L3" = "L2L3",
  "L2L4" = "L2L4",
  "L3L4" = "L3L4",
}

// 前臂
const ForearmPositionTypeEnum = z.enum([
  "RadiusUD",
  "UlnaUD",
  "Radius33",
  "Ulna33",
  "UD",
  "Position33",
  "RadiusAll",
  "UlnaAll",
  "All",
])
export type ForearmPositionType = z.infer<typeof ForearmPositionTypeEnum>
export enum ForearmPositionTypeMap {
  "RadiusUD" = "桡骨UD",
  "UlnaUD" = "尺骨UD",
  "Radius33" = "桡骨33%",
  "Ulna33" = "尺骨33%",
  "UD" = "桡尺骨UD",
  "Position33" = "桡尺骨33%",
  "RadiusAll" = "桡骨全部",
  "UlnaAll" = "尺骨全部",
  "All" = "全部",
}

// 全身
const FullBodyPositionTypeEnum = z.enum([
  "Head",
  "LeftUpLimb",
  "LeftLeg",
  "LeftTrunk",
  "LeftWB",
  "RightUpLimb",
  "RightLeg",
  "RightTrunk",
  "RightWB",
  "Limb",
  "Leg",
  "Trunk",
  "Rib",
  "Pelvis",
  "Spine",
  "WB",
])
export type FullBodyPositionType = z.infer<typeof FullBodyPositionTypeEnum>
export enum FullBodyPositionTypeMap {
  "Head" = "头颅",
  "LeftUpLimb" = "左上肢",
  "LeftLeg" = "左大腿",
  "LeftTrunk" = "左躯干",
  "LeftWB" = "左全身",
  "RightUpLimb" = "右上肢",
  "RightLeg" = "右大腿",
  "RightTrunk" = "右躯干",
  "RightWB" = "右全身",
  "Limb" = "上肢",
  "Leg" = "大腿",
  "Trunk" = "躯干",
  "Rib" = "肋骨",
  "Pelvis" = "骨盆",
  "Spine" = "脊椎",
  "WB" = "全身",
}

// 手掌
const HandPositionTypeEnum = z.enum(["All"])
export type HandPositionType = z.infer<typeof HandPositionTypeEnum>
export enum HandPositionTypeMap {
  "All" = "全部",
}
// 侧位脊柱
const LateralSpinePositionTypeEnum = z.enum([
  "B1",
  "B2",
  "B3",
  "B4",
  "B1B2",
  "B1B3",
  "B1B4",
  "B2B3",
  "B2B4",
  "B3B4",
])
export type LateralSpinePositionType = z.infer<
  typeof LateralSpinePositionTypeEnum
>
export enum LateralSpinePositionTypeMap {
  "B1" = "腰椎一",
  "B2" = "腰椎二",
  "B3" = "腰椎三",
  "B4" = "腰椎四",
  "B1B2" = "B1-B2",
  "B1B3" = "B1-B3",
  "B1B4" = "B1-B4",
  "B2B3" = "B2-B3",
  "B2B4" = "B2-B4",
  "B3B4" = "B3-B4",
}
// 矫形膝
const OrthopedicKneePositionTypeEnum = z.enum(["All"])
export type OrthopedicKneePositionType = z.infer<
  typeof OrthopedicKneePositionTypeEnum
>
export enum OrthopedicKneePositionTypeMap {
  "All" = "全部",
}
// 矫形髋
const OrthopedicHipPositionTypeEnum = z.enum([
  "Area1",
  "Area2",
  "Area3",
  "Area4",
  "Area5",
  "Area6",
  "Area7",
])
export type OrthopedicHipPositionType = z.infer<
  typeof OrthopedicHipPositionTypeEnum
>
export enum OrthopedicHipPositionTypeMap {
  "Area1" = "外上部",
  "Area2" = "中部外侧",
  "Area3" = "外下部",
  "Area4" = "假体远端",
  "Area5" = "内下部",
  "Area6" = "中部内侧",
  "Area7" = "内上部",
}
// 矫形髋增强信息
const OrthopedicHipEnhancedPositionTypeEnum = z.enum([
  "Area1A",
  "Area1B",
  "Area1C",
  "Area2A",
  "Area2B",
  "Area2C",
  "Area3A",
  "Area3B",
  "Area3C",
  "Area4",
  "Area5A",
  "Area5B",
  "Area5C",
  "Area6A",
  "Area6B",
  "Area6C",
  "Area7A",
  "Area7B",
  "Area7C",
])
export type OrthopedicHipEnhancedPositionType = z.infer<
  typeof OrthopedicHipEnhancedPositionTypeEnum
>
export enum OrthopedicHipEnhancedPositionTypeMap {
  "Area1A" = "1A",
  "Area1B" = "1B",
  "Area1C" = "1C",
  "Area2A" = "2A",
  "Area2B" = "2B",
  "Area2C" = "2C",
  "Area3A" = "3A",
  "Area3B" = "3C",
  "Area3C" = "3B",
  "Area4" = "4",
  "Area5A" = "5A",
  "Area5B" = "5B",
  "Area5C" = "5C",
  "Area6A" = "6A",
  "Area6B" = "6B",
  "Area6C" = "6C",
  "Area7A" = "7A",
  "Area7B" = "7B",
  "Area7C" = "7C",
}

// todo 未完成

export type AllPositionType =
  | LeftFemurPositionType
  | OrthostaticSpinePositionType
  | ForearmPositionType
  | FullBodyPositionType
  | HandPositionType
  | LateralSpinePositionType
  | OrthopedicHipPositionTypeMap

// BMD_T  部位对应 标签
// OrthostaticSpine 正位脊柱
// LeftFemur, RightFemur, BiFemur  股骨
// FullBody 全身
// LateralSpine 侧位脊柱
// Forearm 前臂
// 左侧股骨部位
const LeftFemurBMD_TTypeEnum = z.enum([
  "Neck",
  "Wards",
  "GreaterTrochanter",
  "All",
])
export type LeftFemurBMD_TType = z.infer<typeof LeftFemurBMD_TTypeEnum>
export enum LeftFemurBMD_T_Map {
  "Neck" = 0,
  "Wards" = 1,
  "GreaterTrochanter" = 2,
  "All" = 4,
}
// 正位脊柱
const OrthostaticSpineBMD_TTypeEnum = z.enum([
  "L1",
  "L2",
  "L3",
  "L4",
  "L1L2",
  "L1L3",
  "L1L4",
  "L2L3",
  "L2L4",
  "L3L4",
])
export type OrthostaticSpineBMD_TType = z.infer<
  typeof OrthostaticSpineBMD_TTypeEnum
>
export enum OrthostaticSpineBMD_T_Map {
  "L1" = 19,
  "L2" = 20,
  "L3" = 21,
  "L4" = 22,
  "L1L2" = 26,
  "L1L3" = 27,
  "L1L4" = 28,
  "L2L3" = 29,
  "L2L4" = 30,
  "L3L4" = 31,
}
// 前臂
const ForearmBMD_TTypeEnum = z.enum(["RadiusUD", "Radius33", "RadiusAll"])
export type ForearmBMD_TType = z.infer<typeof ForearmBMD_TTypeEnum>
export enum ForearmBMD_T_Map {
  "RadiusUD" = 1,
  "Radius33" = 3,
  "RadiusAll" = 27,
}
// 全身
const FullBodyBMD_TTypeEnum = z.enum(["WB"])
export type FullBodyBMD_TType = z.infer<typeof FullBodyBMD_TTypeEnum>
export enum FullBodyBMD_T_Map {
  "WB" = 7,
}
// 侧位脊柱
const LateralSpineBMD_TTypeEnum = z.enum(["B2", "B3", "B4", "B2B3", "B3B4"])
export type LateralSpineBMD_TType = z.infer<typeof LateralSpineBMD_TTypeEnum>
export enum LateralSpineBMD_T_Map {
  "B2" = 20,
  "B3" = 21,
  "B4" = 22,
  "B2B3" = 29,
  "B3B4" = 31,
}

// todo 未完成

export const MiddlePointSchema = z.object({
  X: z.number(),
  Y: z.number(),
})

export const BmdTValueSchema = z.object({
  Label: z.number(),
  BMD: z.number().array(),
  Xrange: z.number().array(),
  MiddlePoint: z.object({
    P1: MiddlePointSchema,
    P2: MiddlePointSchema,
    P3: MiddlePointSchema,
    P4: MiddlePointSchema,
    P5: MiddlePointSchema.nullable(),
    P6: MiddlePointSchema.nullable(),
    P7: MiddlePointSchema.nullable(),
    P8: MiddlePointSchema.nullable(),
  }),
})

export const BmdTChartResultSchema = z.object({
  Sex: z.string(),
  SearchKey: z.string().array(),
  Weight: z.number(),
  Tvalue: z.number().array(),
  BMD_T: BmdTValueSchema.array(),
})
export type BmdTValue = z.infer<typeof BmdTValueSchema>
export type BmdTChartResult = z.infer<typeof BmdTChartResultSchema>

const FractureRiskSchema = z.object({
  TenYearFractureProbability: z.object({
    MajorOsteoporotic: z.number(),
    HipFracture: z.number(),
  }),
})

const _BaseResult = z.object({
  AnalysisId: z.string().uuid(),
  BmdTChartResult: BmdTChartResultSchema.nullable().optional(),
  FractureRisk: FractureRiskSchema.nullable()
})

export const AnalysisResultKindSchema = z.enum([
  "base-result",
  "left-femur-result", //左侧股骨
  "atypical-femur-result", //非典型股骨骨折
  "orthostatic-spine-result", //正位脊柱
  "right-femur-result", //右侧股骨
  "small-animal-result", //小动物
  "orthopedic-knee-result", //矫形膝
  "orthopedic-hip-result", //矫形髋
  "lateral-spine-result", //侧位脊柱
  "kid-result", //儿童
  "hand-result", //手臂
  "full-body-result", //全身
  "forearm-result", //前臂分析
  "biFemur-result", //双股骨
  "water-model-result", //水膜
])

export type AnalysisResultKind = z.infer<typeof AnalysisResultKindSchema>

// 前臂
export const BoneDensityValue = z.object({
  BMD: z.number().or(z.nan()),
  BMC: z.number().or(z.nan()),
  Area: z.number().or(z.nan()),
  Tvalue: z.number().or(z.nan()).nullable(),
  Zvalue: z.number().or(z.nan()).nullable(),
})

export type BoneDensity = z.infer<typeof BoneDensityValue>

export const ForearmBoneDensity = z.object({
  RadiusUD: BoneDensityValue,
  UlnaUD: BoneDensityValue,
  Radius33: BoneDensityValue,
  Ulna33: BoneDensityValue,
  UD: BoneDensityValue,
  Position33: BoneDensityValue,
  RadiusAll: BoneDensityValue,
  UlnaAll: BoneDensityValue,
  All: BoneDensityValue,
})

// 全身
export const FullBodyBoneDensity = z.object({
  Head: BoneDensityValue,
  LeftUpLimb: BoneDensityValue,
  LeftLeg: BoneDensityValue,
  LeftTrunk: BoneDensityValue,
  LeftWB: BoneDensityValue,
  RightUpLimb: BoneDensityValue,
  RightLeg: BoneDensityValue,
  RightTrunk: BoneDensityValue,
  RightWB: BoneDensityValue,
  Limb: BoneDensityValue,
  Leg: BoneDensityValue,
  Trunk: BoneDensityValue,
  Rib: BoneDensityValue,
  Pelvis: BoneDensityValue,
  Spine: BoneDensityValue,
  WB: BoneDensityValue,
})

export const FullBodyAHAValue = z.object({
  TissuePerFat: z.number(),
  Percentile: z.number().nullable(),
  Weight: z.number(),
  AreaPerFat: z.number(),
  Tissue: z.number(),
  Fat: z.number(),
  Lean: z.number(),
  BMC: z.number(),
  NonFat: z.number(),
})

export const FullBodyAHA = z.object({
  LeftUpLimb: FullBodyAHAValue,
  LeftLeg: FullBodyAHAValue,
  LeftTrunk: FullBodyAHAValue,
  LeftWB: FullBodyAHAValue,
  RightUpLimb: FullBodyAHAValue,
  RightLeg: FullBodyAHAValue,
  RightTrunk: FullBodyAHAValue,
  RightWB: FullBodyAHAValue,
  Limb: FullBodyAHAValue,
  Leg: FullBodyAHAValue,
  Trunk: FullBodyAHAValue,
  Android: FullBodyAHAValue,
  Gynoid: FullBodyAHAValue,
  WB: FullBodyAHAValue,
})

export const FullBodyAhaKeysSchema = z.enum([
  "LeftUpLimb",
  "LeftLeg",
  "LeftTrunk",
  "LeftWB",
  "RightUpLimb",
  "RightLeg",
  "RightTrunk",
  "RightWB",
  "Limb",
  "Leg",
  "Trunk",
  "Android",
  "Gynoid",
  "WB",
])
export type FullBodyAHAKeysMap = z.infer<typeof FullBodyAhaKeysSchema>

export const Infor = z.object({
  AvgTissueThickness: z.number().or(z.nan()),
  TissuePerFat: z.number().or(z.nan()),
})

// 左侧股骨
export const LeftFemurBoneDensity = z.object({
  Neck: BoneDensityValue,
  UpNeck: BoneDensityValue,
  DownNeck: BoneDensityValue,
  Wards: BoneDensityValue,
  GreaterTrochanter: BoneDensityValue,
  FemoralShaft: BoneDensityValue,
  All: BoneDensityValue,
})

export const HipJointAxisLength = z.object({
  ComparAvg: z.number(),
  Length: z.number(), //todo: need to fix other place, due to this change
})

export const MechanicalAnalysis = z.object({
  SideView: z.string(),
  MechanicalIndex: z.number(),
  CSMI: z.number(),
  CSA: z.number(),
  D1: z.number(),
  D2: z.number(),
  D3: z.number(),
  Y: z.number(),
  Alpha: z.number(),
  Theta: z.number(),
})

export const HipGeometrySchema = z.object({
  NeckCorticalBoneWidth: z.number(),
  NeckCorticalBoneRatio: z.number(),
  ShaftCorticalBoneWidth: z.number(),
  ShaftCorticalBoneRatio: z.number(),
})

export const LeftFemurAHA = z.object({
  HipJointAxisLength: HipJointAxisLength,
  FemoralNeckAngle: z.number(),
  FemoralNeckMinWidth: z.number(),
  MechanicalAnalysis: MechanicalAnalysis,
  HipGeometry: HipGeometrySchema.nullable(),
})

// 正位脊柱
export const OrthSpinBoneDensity = z.object({
  L1: BoneDensityValue,
  L2: BoneDensityValue,
  L3: BoneDensityValue,
  L4: BoneDensityValue,
  L1L2: BoneDensityValue,
  L1L3: BoneDensityValue,
  L1L4: BoneDensityValue,
  L2L3: BoneDensityValue,
  L2L4: BoneDensityValue,
  L3L4: BoneDensityValue,
})

// 侧位脊柱
const LateralSpineBoneDensity = z.object({
  B1: BoneDensityValue,
  B2: BoneDensityValue,
  B3: BoneDensityValue,
  B4: BoneDensityValue,
  B1B2: BoneDensityValue,
  B1B3: BoneDensityValue,
  B1B4: BoneDensityValue,
  B2B3: BoneDensityValue,
  B2B4: BoneDensityValue,
  B3B4: BoneDensityValue,
})

// 手臂
const HandBoneDensity = z.object({
  All: BoneDensityValue,
})

// 矫形膝
const Orthopedic = z.object({
  AvgTissueThickness: z.number(),
  TissuePerFat: z.number(),
})
const OrthopedicKneeBoneDensity = z.object({
  All: BoneDensityValue,
})

//矫形髋
const StandardGruenBoneDensity = z.object({
  Area1: BoneDensityValue,
  Area2: BoneDensityValue,
  Area3: BoneDensityValue,
  Area4: BoneDensityValue,
  Area5: BoneDensityValue,
  Area6: BoneDensityValue,
  Area7: BoneDensityValue,
})
const EnhancedGruenBoneDensity = z.object({
  Area1A: BoneDensityValue,
  Area1B: BoneDensityValue,
  Area1C: BoneDensityValue,
  Area2A: BoneDensityValue,
  Area2B: BoneDensityValue,
  Area2C: BoneDensityValue,
  Area3A: BoneDensityValue,
  Area3B: BoneDensityValue,
  Area3C: BoneDensityValue,
  Area4: BoneDensityValue,
  Area5A: BoneDensityValue,
  Area5B: BoneDensityValue,
  Area5C: BoneDensityValue,
  Area6A: BoneDensityValue,
  Area6B: BoneDensityValue,
  Area6C: BoneDensityValue,
  Area7A: BoneDensityValue,
  Area7B: BoneDensityValue,
  Area7C: BoneDensityValue,
})

export const EvaluationValue = z.object({
  TissuePerFat: z.number(),
  TissuePerLean: z.number(),
  Percentile: z.number().nullable(),
})

export const OrthSpinAHA = z.object({
  WBEvaluation: EvaluationValue,
  OrthostaticSpine: EvaluationValue,
})

export const BaseResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["base-result"]),
    AnalysisId: z.string().uuid(),
  })
  .extend(_BaseResult.shape)

export const LeftFemurResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["left-femur-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: LeftFemurBoneDensity,
    AHA: LeftFemurAHA.nullable(),
    Infor: Infor,
  })
  .extend(_BaseResult.shape)

export type LeftFemurResult = z.infer<typeof LeftFemurResultSchema>

export const AtypicalFemurResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["atypical-femur-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: z.object({
      ToDo: BoneDensityValue,
    }),
  })
  .extend(_BaseResult.shape)

const SpineLabelSchema = z.enum(["L1", "L2", "L3", "L4"])

export const OrthostaticSpineResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["orthostatic-spine-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: OrthSpinBoneDensity,
    AHA: OrthSpinAHA,
    IgnoredSpines: z.array(SpineLabelSchema).optional().nullable(),
    Infor: Infor,
  })
  .extend(_BaseResult.shape)

export const RightFemurResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["right-femur-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: LeftFemurBoneDensity,
    AHA: LeftFemurAHA,
    Infor: Infor,
  })
  .extend(_BaseResult.shape)

export type RightFemurResult = z.infer<typeof RightFemurResultSchema>

export const FullBodyInfor = z.object({
  AvgTissueThickness: z.number(),
  TissuePerFat: z.number(),
  BodyMassIndex: z.number(),
  FatMassIndex: z.number(),
  AGRatio: z.number(),
  VisceraFatMass: z.number(),
  VisceraFatVolume: z.number(),
  TrunkPerFat: z.number().or(z.nan()),
  LegPerFat: z.number().or(z.nan()),
  LimbsPerFat: z.number().or(z.nan()),
  RelativeSkeletalMuscleIndex: z.number(),
  RestMetabolicRate: z.number(),
  TotalBodyWater: z.number(),
  IntracellularWater: z.number(),
  ExtracellularWater: z.number(),
})
export type FullBodyInforResult = z.infer<typeof FullBodyInfor>

export const SmallAnimalResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["small-animal-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: FullBodyBoneDensity,
    AHA: FullBodyAHA,
    Infor: FullBodyInfor,
  })
  .extend(_BaseResult.shape)

export const OrthopedicKneeResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["orthopedic-knee-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: OrthopedicKneeBoneDensity,
    Orthopedic: Orthopedic.nullable(),
    Infor: Infor,
  })
  .extend(_BaseResult.shape)

export const OrthopedicHipResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["orthopedic-hip-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: StandardGruenBoneDensity,
    EnhancedGruenBoneDensity: EnhancedGruenBoneDensity,
    Orthopedic: Orthopedic.nullable(),
    Infor: Infor,
  })
  .extend(_BaseResult.shape)

export const LateralSpineResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["lateral-spine-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: LateralSpineBoneDensity,
    Infor: Infor,
  })
  .extend(_BaseResult.shape)

export const KidResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["kid-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: FullBodyBoneDensity,
    AHA: FullBodyAHA,
    Infor: FullBodyInfor,
  })
  .extend(_BaseResult.shape)

export const HandResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["hand-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: HandBoneDensity,
    Infor: Infor,
  })
  .extend(_BaseResult.shape)

export const FullBodyResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["full-body-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: FullBodyBoneDensity,
    AHA: FullBodyAHA,
    Infor: FullBodyInfor,
  })
  .extend(_BaseResult.shape)

export type FullBodyResult = z.infer<typeof FullBodyResultSchema>

export const ForearmResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["forearm-result"]),
    AnalysisId: z.string().uuid(),
    BoneDensity: ForearmBoneDensity,
    Infor: z.object({
      AvgTissueThickness: z.number(),
      TissuePerFat: z.number(),
      // ForearmLength: z.number(),
    }),
  })
  .extend(_BaseResult.shape)

export const BiFemurResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["biFemur-result"]),
    AnalysisId: z.string().uuid(),
  })
  .extend(_BaseResult.shape)

export const WaterModelResultSchema = z
  .object({
    Kind: AnalysisResultKindSchema.extract(["water-model-result"]),
    SpineLines: z.array(StraightLine),
    SpineHeight: z.object({
      L1: z.number(),
      L2: z.number(),
      L3: z.number(),
      L4: z.number(),
    }),
    BoneDensity: WaterModelBoneDensity,
  })
  .extend(_BaseResult.shape)

export const AnalysisResultSchema = z.discriminatedUnion("Kind", [
  BaseResultSchema,
  LeftFemurResultSchema,
  AtypicalFemurResultSchema,
  OrthostaticSpineResultSchema,
  RightFemurResultSchema,
  SmallAnimalResultSchema,
  OrthopedicKneeResultSchema,
  OrthopedicHipResultSchema,
  LateralSpineResultSchema,
  KidResultSchema,
  HandResultSchema,
  FullBodyResultSchema,
  ForearmResultSchema,
  WaterModelResultSchema,
  // BiFemurResultSchema,
])

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>
