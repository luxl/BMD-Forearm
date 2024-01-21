import {
  CurrentAnalysisScanIdAtom,
  AnalysisResultAtom,
} from "@atoms/analysis/analysis-atom"
import { A, D, O, S, pipe } from "@mobily/ts-belt"
import style from "@styles/features/analysis/aha.module.scss"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { FC, useEffect, useState } from "react"

const defaultArm = {
  value: 0,
  label: "",
}

// 髋关节中轴长
const defaultHipJoint = [
  { label: "比较均值", value: "0" },
  { label: "左", value: " 0" },
  { label: "右", value: "0" },
]
// 股骨颈角度
const defaultFemoralNeck = [
  { label: "左", value: "0" },
  { label: "右", value: "0" },
]
// 强度指数
const defaultMechanicalAnalysis = [
  { label: "横截面惯性距", value: "0" },
  { label: "股骨颈横截面面积", value: "0" },
  { label: "d1", value: "" },
  { label: "d2", value: "" },
  { label: "d3", value: "" },
  { label: "y", value: "" },
  { label: "α", value: "" },
  { label: "θ", value: "" },
]
// 髋几何
const defaultHipGeometry = [
  { label: "颈皮质宽度", value: "0" },
  { label: "颈皮质比率", value: "0" },
  { label: "距骨皮质宽度", value: "" },
  { label: "距骨皮质比率", value: "" },
  { label: "股骨干皮质宽度", value: "" },
  { label: "股骨干皮质比率", value: "" },
  { label: "股骨干与颈之间角度", value: "" },
  { label: "股骨颈最小宽度", value: "" },
]

// aha
export const AHA: FC<{}> = () => {
  const [arm, setArm] = useState(defaultArm)
  const [hipJoint, setHipJoint] = useState(defaultHipJoint)
  const [femoralNeck, setFemoralNeck] = useState(defaultFemoralNeck)
  const [mechanicalAnalysis, setMechanicalAnalysis] = useState(
    defaultMechanicalAnalysis,
  )
  const [hipGeometry, setHipGeometry] = useState(defaultHipGeometry)
  const result = useAtomValue(AnalysisResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)

  const r = pipe(result, O.fromNullable, O.flatMap(D.get(currentScanId))) as any
  useEffect(() => {
    if (
      r &&
      r.AHA &&
      r.AHA.HipJointAxisLength &&
      r.AHA.HipJointAxisLength.ComparAvg
    ) {
      setArm({
        label: r.Kind === "left-femur-result" ? "左侧" : "右侧",
        value:
          r.AHA.HipJointAxisLength.Length - r.AHA.HipJointAxisLength.ComparAvg,
      })
      setHipJoint([
        { label: "比较均值", value: r.AHA.HipJointAxisLength.ComparAvg },
        {
          label: "左",
          value:
            r.Kind === "left-femur-result"
              ? r.AHA.HipJointAxisLength.Length + ""
              : "-",
        },
        {
          label: "右",
          value:
            r.Kind === "right-femur-result"
              ? r.AHA.HipJointAxisLength.Length + ""
              : "-",
        },
      ])
      setFemoralNeck([
        {
          label: "左",
          value:
            r.Kind === "left-femur-result" ? r.AHA.FemoralNeckAngle + "" : "-",
        },
        {
          label: "右",
          value:
            r.Kind === "right-femur-result" ? r.AHA.FemoralNeckAngle + "" : "-",
        },
      ])
      setMechanicalAnalysis([
        {
          label: "横截面惯性距",
          value: r.AHA.MechanicalAnalysis.CSMI + "",
        },
        { label: "股骨颈横截面面积", value: r.AHA.MechanicalAnalysis.CSA + "" },
        { label: "d1", value: r.AHA.MechanicalAnalysis.D1 + "mm" },
        { label: "d2", value: r.AHA.MechanicalAnalysis.D2 + "mm" },
        { label: "d3", value: r.AHA.MechanicalAnalysis.D3 + "mm" },
        { label: "y", value: r.AHA.MechanicalAnalysis.Y + "mm" },
        { label: "α", value: r.AHA.MechanicalAnalysis.Alpha + "deg" },
        { label: "θ", value: r.AHA.MechanicalAnalysis.Theta + "deg" },
      ])
      setHipGeometry([
        {
          label: "颈皮质宽度",
          value: r.AHA.HipGeometry
            ? r.AHA.HipGeometry.NeckCorticalBoneWidth + ""
            : "",
        },
        {
          label: "颈皮质比率",
          value: r.AHA.HipGeometry
            ? r.AHA.HipGeometry.NeckCorticalBoneRatio + ""
            : "",
        },
        {
          label: "股骨干皮质宽度",
          value: r.AHA.HipGeometry
            ? r.AHA.HipGeometry.ShaftCorticalBoneWidth + "mm"
            : "",
        },
        {
          label: "股骨干皮质比率",
          value: r.AHA.HipGeometry
            ? r.AHA.HipGeometry.ShaftCorticalBoneRatio + "%"
            : "",
        },
        {
          label: "股骨干与颈之间角度",
          value: r.AHA.MechanicalAnalysis.Theta + "deg",
        },
        { label: "股骨颈最小宽度", value: r.AHA.FemoralNeckMinWidth + "mm" },
      ])
    }
  }, [result, currentScanId])

  return (
    <div className={style.main}>
      <div className={style.compare}>
        <div className={csn(style.group, "flex a-center j-center")}>
          {[-30, -20, -10, 0, 10, 20, 30].map((v, i) => {
            let min = v
            let max = v + 10
            let isExited = false
            if ((arm.value < max && arm.value > min) || v === arm.value) {
              isExited = true
            } else {
              isExited = false
            }
            if (!r || !r.AHA) {
              isExited = false
            }
            let position = (arm.value > v ? arm.value - v : arm.value) * 10
            if (arm.value === v) position = 0
            return (
              <div className={style.item} key={i}>
                <div className={style.desc}>{v !== 0 ? v : "均值"}</div>
                {isExited ? (
                  <div
                    className={style.arm}
                    style={{
                      left: position + "%",
                    }}
                  >
                    <div className={style.label}>
                      {arm.label + " = " + arm.value}
                    </div>
                  </div>
                ) : (
                  ""
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className={style.shaftLength}>
        <div className={csn(style.group, "flex a-center")}>
          <div className={style.itemBox}>
            <div className={style.title}>髋关节中轴长（mm）</div>
            <div className={csn(style.subItem, "flex a-center")}>
              {hipJoint.map((v, i) => {
                return (
                  <div className={style.item} key={i}>
                    <div className={style.label}>{v.label}</div>
                    <div className={style.desc}>{v.value || "-"}</div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className={style.itemBox}>
            <div className={style.title}>股骨颈角度（°）</div>
            <div className={csn(style.subItem, "flex a-center")}>
              {femoralNeck.map((v, i) => {
                return (
                  <div className={style.item} key={i}>
                    <div className={style.label}>{v.label}</div>
                    <div className={style.desc}>{v.value || "-"}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div className={csn(style.group, "flex")}>
          <div className={style.itemBox}>
            <div className={style.title}>
              强度指数：
              {(r && r.AHA && r.AHA.MechanicalAnalysis?.MechanicalIndex) || 0}
            </div>
            <div className={csn(style.subItem)}>
              {mechanicalAnalysis.map((v, i) => {
                return (
                  <div
                    className={csn(
                      style.item,
                      style.lineItem,
                      "flex a-center j-center",
                    )}
                    key={i}
                  >
                    <div className={style.label}>{v.label}</div>
                    <div className={style.desc}>{v.value || "-"}</div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className={csn(style.itemBox, style.marginLeft)}>
            <div className={style.title}>髋几何</div>
            <div className={csn(style.subItem)}>
              {hipGeometry.map((v, i) => {
                return (
                  <div
                    className={csn(
                      style.item,
                      style.lineItem,
                      "flex a-center j-center",
                    )}
                    key={i}
                  >
                    <div className={style.label}>{v.label}</div>
                    <div className={style.desc}>{v.value || "-"}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
