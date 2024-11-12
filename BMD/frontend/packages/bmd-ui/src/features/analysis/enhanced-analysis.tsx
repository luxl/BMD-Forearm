import {
  CurrentAnalysisScanIdAtom,
  AnalysisResultAtom,
} from "@atoms/analysis/analysis-atom"
import { D, O, pipe } from "@mobily/ts-belt"
import {
  AnalysisResult,
  FullBodyInforResult,
} from "@schema/analysis/analysis-result-schema"
import style from "@styles/features/analysis/enhanced-analysis.module.scss"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { FC, useMemo } from "react"
import { match } from "ts-pattern"

// 增强分析
export const EnhancedAnalysis: FC<{}> = () => {
  const result = useAtomValue(AnalysisResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)

  const infor = useMemo(
    () =>
      pipe(
        result,
        D.get(currentScanId),
        O.flatMap((ss) => {
          return match<AnalysisResult, FullBodyInforResult>(ss)
            .with({ Kind: "full-body-result" }, (v) => v.Infor)
            .otherwise(() => D.makeEmpty())
        }),
        O.toNullable,
      ),
    [currentScanId, result],
  )

  return (
    <div className={style.main}>
      <div className={style.group}>
        <div className={style.title}>脂肪比率：</div>
        <div className={csn(style.list, "flex a-center")}>
          <div className={style.item}>
            <div className={style.label}>躯干脂肪重量/全身脂肪重量</div>
            <div className={style.desc}>
              {infor?.TrunkPerFat && !isNaN(infor?.TrunkPerFat)
                ? (infor?.TrunkPerFat! * 100).toFixed(3) + "%"
                : "-"}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>腿部脂肪重量/全身脂肪重量</div>
            <div className={style.desc}>
              {infor?.LegPerFat && !isNaN(infor?.LegPerFat)
                ? (infor?.LegPerFat! * 100).toFixed(3) + "%"
                : "-"}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>四肢脂肪重量/躯干脂肪重量</div>
            <div className={style.desc}>
              {infor?.LimbsPerFat && !isNaN(infor?.LimbsPerFat)
                ? (infor?.LimbsPerFat! * 100).toFixed(3) + "%"
                : "-"}
            </div>
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.title}>预计内脏脂肪组织：</div>
        <div className={csn(style.list, "flex a-center")}>
          <div className={style.item}>
            <div className={style.label}>体积</div>
            <div className={style.desc}>
              {infor?.VisceraFatVolume && !isNaN(infor?.VisceraFatVolume)
                ? (infor?.VisceraFatVolume).toFixed(3) + "g"
                : "-"}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>质量</div>
            <div className={style.desc}>
              {infor?.VisceraFatMass && !isNaN(infor?.VisceraFatMass)
                ? (infor?.VisceraFatMass).toFixed(3) + "g"
                : "-"}
            </div>
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.title}>静息代谢率（RMR）：</div>
        <div className={csn(style.trim, "flex a-center")}>
          <div className={style.label}>
            {infor?.RestMetabolicRate && !isNaN(infor?.RestMetabolicRate)
              ? (infor?.RestMetabolicRate).toFixed(3) + "卡/日"
              : "-"}
          </div>
          {/*<div className={style.desc}>Mifflin-St Jeor</div>*/}
        </div>
      </div>
      <div className={style.group}>
        <div className={style.title}>相对骨骼肌肉指数（RSMI）</div>
        <div className={csn(style.trim, "flex a-center")}>
          <div className={style.label}>
            {infor?.RelativeSkeletalMuscleIndex &&
            !isNaN(infor?.RelativeSkeletalMuscleIndex)
              ? (infor?.RelativeSkeletalMuscleIndex).toFixed(3) + " kg/m^2"
              : "-"}
          </div>
          {/*<div className={style.desc}>Baumgartner</div>*/}
        </div>
      </div>
      <div className={style.group}>
        <div className={style.title}>水化水平</div>
        <div className={csn(style.list, "flex a-center")}>
          <div className={style.item}>
            <div className={style.label}>全身含水量（TBW）</div>
            <div className={style.desc}>
              {infor?.TotalBodyWater && !isNaN(infor?.TotalBodyWater)
                ? (infor?.TotalBodyWater).toFixed(3) + " kg"
                : "-"}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>细胞内液</div>
            <div className={style.desc}>
              {infor?.IntracellularWater && !isNaN(infor?.IntracellularWater)
                ? (infor?.IntracellularWater).toFixed(3) + " kg"
                : "-"}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>细胞外液</div>
            <div className={style.desc}>
              {infor?.ExtracellularWater && !isNaN(infor?.ExtracellularWater)
                ? (infor?.ExtracellularWater).toFixed(3) + " kg"
                : "-"}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
