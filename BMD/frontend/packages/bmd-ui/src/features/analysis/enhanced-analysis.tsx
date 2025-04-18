import {
  CurrentAnalysisScanIdAtom,
  AnalysisResultAtom,
  Numerical,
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
import { match, P } from "ts-pattern"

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
              {match(infor?.TrunkPerFat)
                .with(P.number, (p) => {
                  return match(p)
                    .with(0, () => 0)
                    .otherwise((p) => (p * 100).toFixed(3) + "%")
                })
                .otherwise(() => "-")}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>腿部脂肪重量/全身脂肪重量</div>
            <div className={style.desc}>
              {match(infor?.LegPerFat)
                .with(P.number, (p) => {
                  return match(p)
                    .with(0, () => 0)
                    .otherwise((p) => (p * 100).toFixed(3) + "%")
                })
                .otherwise(() => "-")}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>四肢脂肪重量/躯干脂肪重量</div>
            <div className={style.desc}>
              {match(infor?.LimbsPerFat)
                .with(P.number, (p) => {
                  return match(p)
                    .with(0, () => 0)
                    .otherwise((p) => (p * 100).toFixed(3) + "%")
                })
                .otherwise(() => "-")}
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
              {Numerical(infor?.VisceraFatVolume, 3, "-", "g")}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>质量</div>
            <div className={style.desc}>
              {Numerical(infor?.VisceraFatMass, 3, "-", "g")}
            </div>
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.title}>静息代谢率（RMR）：</div>
        <div className={csn(style.trim, "flex a-center")}>
          <div className={style.label}>
            {Numerical(infor?.RestMetabolicRate, 3, "-", "卡/日")}
          </div>
          {/*<div className={style.desc}>Mifflin-St Jeor</div>*/}
        </div>
      </div>
      <div className={style.group}>
        <div className={style.title}>相对骨骼肌肉指数（RSMI）</div>
        <div className={csn(style.trim, "flex a-center")}>
          <div className={style.label}>
            {Numerical(infor?.RelativeSkeletalMuscleIndex, 3, "-", " kg/m^2")}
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
              {Numerical(infor?.TotalBodyWater, 3, "-", " kg")}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>细胞内液</div>
            <div className={style.desc}>
              {Numerical(infor?.IntracellularWater, 3, "-", " kg")}
            </div>
          </div>
          <div className={style.item}>
            <div className={style.label}>细胞外液</div>
            <div className={style.desc}>
              {Numerical(infor?.ExtracellularWater, 3, "-", " kg")}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
