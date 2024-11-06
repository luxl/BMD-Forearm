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
              {Math.floor(infor?.TrunkPerFat! * 100 * 1000) / 1000 || " - "}%
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>腿部脂肪重量/全身脂肪重量</div>
            <div className={style.desc}>
              {Math.floor(infor?.LegPerFat! * 100 * 1000) / 1000 || " - "}%
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>四肢脂肪重量/躯干脂肪重量</div>
            <div className={style.desc}>
              {Math.floor(infor?.LimbsPerFat! * 100 * 1000) / 1000 || " - "}%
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
              {infor?.VisceraFatVolume
                ? Math.floor(infor.VisceraFatVolume * 1000) / 1000
                : " - "}
              cm^3
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>质量</div>
            <div className={style.desc}>
              {infor?.VisceraFatMass
                ? Math.floor(infor.VisceraFatMass * 1000) / 1000
                : " - "}
              g
            </div>
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.title}>静息代谢率（RMR）：</div>
        <div className={csn(style.trim, "flex a-center")}>
          <div className={style.label}>
            {infor?.RestMetabolicRate
              ? Math.floor(infor.RestMetabolicRate * 1000) / 1000
              : " - "}
            卡/日
          </div>
          {/*<div className={style.desc}>Mifflin-St Jeor</div>*/}
        </div>
      </div>
      <div className={style.group}>
        <div className={style.title}>相对骨骼肌肉指数（RSMI）</div>
        <div className={csn(style.trim, "flex a-center")}>
          <div className={style.label}>
            {infor?.RelativeSkeletalMuscleIndex
              ? Math.floor(infor.RelativeSkeletalMuscleIndex * 1000) / 1000
              : " - "}
            kg/m^2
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
              {infor?.TotalBodyWater
                ? Math.floor(infor.TotalBodyWater * 1000) / 1000
                : " - "}
              kg
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>细胞内液</div>
            <div className={style.desc}>
              {infor?.IntracellularWater
                ? Math.floor(infor.IntracellularWater * 1000) / 1000
                : " - "}
              kg
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>细胞外液</div>
            <div className={style.desc}>
              {infor?.ExtracellularWater
                ? Math.floor(infor.ExtracellularWater * 1000) / 1000
                : " - "}
              kg
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
