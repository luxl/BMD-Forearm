import {
  CurrentAnalysisScanIdAtom,
  ResultAtom,
} from "@atoms/analysis/analysis-atom"
import { AnalysisResult } from "@schema/analysis/analysis-result-schema"
import style from "@styles/features/analysis/aha.module.scss"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { FC, useEffect, useState } from "react"

const defaultArm = {
  value: -1.4,
  label: "左侧",
}

// 髋关节中轴长
const defaultHipJoint = [
  { label: "比较均值", value: 0 },
  { label: "左", value: 0 },
  { label: "右", value: 0 },
]
// 股骨颈角度
const defaultFemoralNeck = [
  { label: "左", value: 0 },
  { label: "右", value: 0 },
]
// 强度指数
const defaultMechanicalAnalysis = [
  { label: "横截面惯性距", value: 0 },
  { label: "股骨颈横截面面积", value: 0 },
  { label: "d1", value: "" },
  { label: "d2", value: "" },
  { label: "d3", value: "" },
  { label: "y", value: "" },
  { label: "α", value: "" },
  { label: "θ", value: "" },
]
// 髋几何
const defaultHipGeometry = [
  { label: "颈皮质宽度", value: 0 },
  { label: "颈皮质比率", value: 0 },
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
  const result = useAtomValue(ResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)

  useEffect(() => {
    // const r = pipe(result, O.fromNullable, O.flatMap(D.get(currentScanId)))
    // todo 删除
    const r: AnalysisResult = {
      Kind: "left-femur-result",
      AnalysisId: "asdfasf",
      AHA: {
        FemoralNeckAngle: 1,
        HipJointAxisLength: {
          ComparAvg: 2,
          Left: 3,
        },
        MechanicalAnalysis: {
          Alpha: 2,
          CSA: 3,
          CSMI: 4,
          D1: 1,
          D2: 2,
          D3: 3,
          MechanicalIndex: 4,
          SideView: "aaaa",
          Theta: 5,
          Y: 5,
        },
      },
      BoneDensity: {
        All: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        DownNeck: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        FemoralShaft: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        GreaterTrochanter: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        Neck: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        UpNeck: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        Wards: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
      },
      Infor: {
        AvgTissueThickness: 55,
        TissuePerFat: 56,
      },
    }
    if (r && r.AHA) {
      setHipJoint([
        { label: "比较均值", value: r.AHA.HipJointAxisLength.ComparAvg },
        { label: "左", value: r.AHA.HipJointAxisLength.Left },
        { label: "右", value: 0 },
      ])
      setMechanicalAnalysis([
        {
          label: "横截面惯性距",
          value: r.AHA.MechanicalAnalysis.MechanicalIndex,
        },
        { label: "股骨颈横截面面积", value: r.AHA.MechanicalAnalysis.SideView },
        { label: "d1", value: r.AHA.MechanicalAnalysis.D1 },
        { label: "d2", value: r.AHA.MechanicalAnalysis.D2 },
        { label: "d3", value: r.AHA.MechanicalAnalysis.D3 },
        { label: "y", value: r.AHA.MechanicalAnalysis.Y },
        { label: "α", value: r.AHA.MechanicalAnalysis.Alpha },
        { label: "θ", value: r.AHA.MechanicalAnalysis.Theta },
      ])
      setHipGeometry([
        { label: "颈皮质宽度", value: 0 },
        { label: "颈皮质比率", value: 0 },
        { label: "距骨皮质宽度", value: "" },
        { label: "距骨皮质比率", value: "" },
        { label: "股骨干皮质宽度", value: "" },
        { label: "股骨干皮质比率", value: "" },
        { label: "股骨干与颈之间角度", value: r.AHA.MechanicalAnalysis.Theta },
        { label: "股骨颈最小宽度", value: "" },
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
        <div className={csn(style.group, "flex a-center")}>
          <div className={style.itemBox}>
            <div className={style.title}>强度指数：20</div>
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
