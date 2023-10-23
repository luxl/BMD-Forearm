import { analysisApiClient } from "@api/analysis-api"
import { patientApiClient } from "@api/patient-api"
import { studyApiClient } from "@api/study-api"
import {
  CurrentAnalysisScanIdAtom,
  CurrentProtocolDetailAtom,
  ResultAtom,
  currentAnalysisPatientAtom,
} from "@atoms/analysis/analysis-atom"
import { A, D, F, O, S, pipe } from "@mobily/ts-belt"
import {
  BoneDensity,
  LeftFemurResult,
  RightFemurResult,
} from "@schema/analysis/analysis-result-schema"
import { FractureResult } from "@schema/analysis/ten-year-fracture-schema"
import style from "@styles/features/analysis/fracture-risk.module.scss"
import { Button, Checkbox, Radio, Select, message } from "antd"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"
import { z } from "zod"

const CheckboxGroup = Checkbox.Group
const PlainTypeEnum = z.enum([
  "ChronicAlcoholism",
  "ParentFracturedHip",
  "Glucocorticoids",
  "PreviousFracture",
  "SecondaryOsteoporosis",
  "RheumatoidArthritis",
  "CurrentSmoking",
])
type PlainType = z.infer<typeof PlainTypeEnum>

const plainOptions: { value: PlainType; label: string }[] = [
  { value: "ChronicAlcoholism", label: "饮酒(每日三个单位以上)" },
  { value: "ParentFracturedHip", label: "家族史(父母关节骨折)" },
  { value: "Glucocorticoids", label: "糖皮质激素使用史(长期)" },
  { value: "PreviousFracture", label: "骨折史（成人）" },
  { value: "SecondaryOsteoporosis", label: "继发性骨质疏松症" },
  { value: "RheumatoidArthritis", label: "类风湿性关节炎" },
  { value: "CurrentSmoking", label: "吸烟者（目前吸烟者）" },
]

const treatmentOptions: {
  value: "InTreatment" | "IsFracture"
  label: string
}[] = [
  { label: "治疗中", value: "InTreatment" },
  { label: "以前是否骨折（髋关节或脊柱）", value: "IsFracture" },
]
type FemoralNeckOptions = {
  label: string
  value: "left" | "right" | "average"
  desc: string
  isDisabled: boolean
} & BoneDensity
const defaultFemoralNeckOptions: FemoralNeckOptions[] = []

// 骨折风险
export const FractureRisk: FC<{ studyId: string }> = ({ studyId }) => {
  const [femoralNeck, setFemoralNeck] = useState<"left" | "right" | "average">() //股骨颈BMD最低区域
  const [femoralNeckOptions, setFemoralNeckOptions] = useState(
    defaultFemoralNeckOptions,
  )
  const [notRiskFactor, setNotRiskFactor] = useState(false)
  const [riskFactor, setRiskFactor] = useState<PlainType[]>([]) //风险因素
  const [treatmentHistory, setTreatmentHistory] = useState<
    ("InTreatment" | "IsFracture")[]
  >([]) //治疗史
  const [fractureResult, setFractureResult] = useState<FractureResult>({
    hipFracture: 0,
    majorOsteoporotic: 0,
  })
  const currentAnalysisPatient = useAtomValue(currentAnalysisPatientAtom)
  const result = useAtomValue(ResultAtom)
  const protocolDetail = useAtomValue(CurrentProtocolDetailAtom)
  const current = useAtomValue(CurrentAnalysisScanIdAtom)

  const stepList = useMemo(() => {
    return pipe(
      protocolDetail,
      O.fromNullable,
      O.flatMap((s) =>
        s.scans.map((v) => ({ id: v.scan.id, type: v.scan.scanType || "" })),
      ),
      O.getWithDefault([] as { id: string; type: string }[]),
      A.deepFlat,
      F.toMutable,
    )
  }, [protocolDetail])

  useEffect(() => {
    const types = stepList.flatMap((s) => s.type).join("")
    let bmdLeft: BoneDensity | null = null
    let bmdRight: BoneDensity | null = null
    let options = femoralNeckOptions
    stepList.map((s) => {
      if (s.type === "LeftFemur") {
        bmdLeft = (result[s.id] as LeftFemurResult)?.BoneDensity["Neck"]
      }
      if (s.type === "RightFemur") {
        bmdRight = (result[s.id] as RightFemurResult)?.BoneDensity["Neck"]
      }
    })
    stepList.map((s) => {
      match([
        types,
        pipe(
          result[s.id],
          O.fromNullable,
          O.map(D.isNotEmpty),
          O.getWithDefault(false),
        ),
      ])
        .with(["LeftFemur", true], () => {
          options = [
            {
              label: "左",
              value: "left",
              Area: bmdLeft?.Area || 0,
              BMC: bmdLeft?.BMC || 0,
              BMD: bmdLeft?.BMD || 0,
              Tvalue: bmdLeft?.Tvalue || 0,
              Zvalue: bmdLeft?.Zvalue || 0,
              desc:
                bmdLeft && bmdLeft.BMD ? bmdLeft.BMD + " g/cm²" : "正在计算中",
              isDisabled: bmdLeft && bmdLeft.BMD ? false : true,
            },
          ]
        })
        .with(["RightFemur", true], () => {
          options = [
            {
              label: "右",
              value: "right",
              Area: bmdRight?.Area || 0,
              BMC: bmdRight?.BMC || 0,
              BMD: bmdRight?.BMD || 0,
              Tvalue: bmdRight?.Tvalue || 0,
              Zvalue: bmdRight?.Zvalue || 0,
              desc:
                bmdRight && bmdRight.BMD
                  ? bmdRight.BMD + " g/cm²"
                  : "正在计算中",
              isDisabled: bmdRight && bmdRight.BMD ? false : true,
            },
          ]
        })
        .with(
          ["LeftFemurRightFemur", true],
          ["RightFemurLeftFemur", true],
          () => {
            options = [
              {
                label: "左",
                value: "left",
                Area: bmdLeft?.Area || 0,
                BMC: bmdLeft?.BMC || 0,
                BMD: bmdLeft?.BMD || 0,
                Tvalue: bmdLeft?.Tvalue || 0,
                Zvalue: bmdLeft?.Zvalue || 0,
                desc:
                  bmdLeft && bmdLeft.BMD
                    ? bmdLeft.BMD + " g/cm²"
                    : "正在计算中",
                isDisabled: bmdLeft && bmdLeft.BMD ? false : true,
              },
              {
                label: "右",
                value: "right",
                Area: bmdRight?.Area || 0,
                BMC: bmdRight?.BMC || 0,
                BMD: bmdRight?.BMD || 0,
                Tvalue: bmdRight?.Tvalue || 0,
                Zvalue: bmdRight?.Zvalue || 0,
                desc:
                  bmdRight && bmdRight.BMD
                    ? bmdRight.BMD + " g/cm²"
                    : "正在计算中",
                isDisabled: bmdRight && bmdRight.BMD ? false : true,
              },
              {
                label: "平均值",
                value: "average",
                Area:
                  bmdLeft && bmdRight
                    ? (bmdRight?.Area + bmdLeft?.Area) / 2
                    : 0,
                BMC:
                  bmdLeft && bmdRight ? (bmdRight?.BMC + bmdLeft.BMC) / 2 : 0,
                BMD:
                  bmdLeft && bmdRight ? (bmdRight?.BMD + bmdLeft.BMD) / 2 : 0,
                Tvalue:
                  bmdLeft && bmdRight && bmdLeft.Tvalue && bmdRight.Tvalue
                    ? (bmdRight?.Tvalue + bmdLeft?.Tvalue) / 2
                    : 0,
                Zvalue:
                  bmdLeft && bmdRight && bmdLeft.Zvalue && bmdRight.Zvalue
                    ? (bmdRight?.Zvalue + bmdLeft?.Zvalue) / 2
                    : 0,
                desc:
                  bmdLeft && bmdRight
                    ? ((bmdRight.BMD + bmdLeft.BMD) / 2).toFixed(3) + " g/cm²"
                    : "正在计算中",
                isDisabled:
                  bmdLeft && bmdRight && bmdRight.BMD && bmdLeft.BMD
                    ? false
                    : true,
              },
            ]
          },
        )
        .otherwise(() => {})
    })
    setFemoralNeckOptions([...options])
  }, [stepList, result])

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } })
    }
    getStudyItem()
      .then((data) => {
        if (!data?.patientId) return
        const getPatientItem = async () => {
          return await patientApiClient.getPatient({
            params: { id: data.patientId },
          })
        }
        getPatientItem()
          .then((data) => {
            if (data.riskFactor?.excessiveSmoking) {
              riskFactor.push("CurrentSmoking")
            }
            if (data.riskFactor?.chronicAlcoholism) {
              riskFactor.push("ChronicAlcoholism")
            }
            setRiskFactor([...riskFactor])
          })
          .catch((err) => console.log(err.message))
      })
      .catch((err) => console.log(err.message))
  }, [studyId])

  const analysisFractureRisk = () => {
    calcTenYearFractureRisk()
      .then((data) => {
        message.destroy("analysis-fracture-risk-loading")
        setFractureResult({
          hipFracture: (data as FractureResult)?.hipFracture || 0,
          majorOsteoporotic: (data as FractureResult)?.majorOsteoporotic || 0,
        })
        message.success("计算成功")
      })
      .catch((err: any) => {
        console.log(err)
        message.destroy("analysis-fracture-risk-loading")
        message.error("计算失败" + err.message)
      })
  }

  const calcTenYearFractureRisk = async () => {
    const age = pipe(
      currentAnalysisPatient,
      O.fromNullable,
      O.map((s) =>
        pipe(s.birthday, (s) =>
          Math.abs(DateTime.fromISO(s as any).diffNow("year").years),
        ),
      ),
      O.getWithDefault(0),
      F.toMutable,
    )
    const femoral = femoralNeckOptions.filter((s) => s.value === femoralNeck)
    if (femoral.length === 0) return message.info("请选择股骨颈BMD最低区域")
    message.open({
      key: "analysis-fracture-risk-loading",
      type: "loading",
      content: "正在计算中",
      duration: 0,
    })
    const data = {
      Patient: {
        Age: age,
        Height: currentAnalysisPatient.currentHeight,
        Weight: currentAnalysisPatient.currentWeight,
        Sex: currentAnalysisPatient.currentSex,
        Race: currentAnalysisPatient.race,
        Country: "CHINA_SFLB",
      },
      RiskFactors: {
        PreviousFracture: riskFactor.includes("PreviousFracture"),
        ParentFracturedHip: riskFactor.includes("ParentFracturedHip"),
        CurrentSmoking: riskFactor.includes("CurrentSmoking"),
        ChronicAlcoholism: riskFactor.includes("ChronicAlcoholism"),
        Glucocorticoids: riskFactor.includes("Glucocorticoids"),
        RheumatoidArthritis: riskFactor.includes("RheumatoidArthritis"),
        SecondaryOsteoporosis: riskFactor.includes("SecondaryOsteoporosis"),
      },
      FemoralNeck: {
        Area: (femoral && femoral[0]?.Area) || 0,
        BMC: (femoral && femoral[0]?.BMC) || 0,
        BMD: (femoral && femoral[0]?.BMD) || 0,
        Tvalue: (femoral && femoral[0]?.Tvalue) || 0,
        Zvalue: (femoral && femoral[0]?.Zvalue) || 0,
      },
      FRAX: "CHINA",
      NOF_ISCD: {
        InTreatment: treatmentHistory.includes("InTreatment"),
        IsFracture: treatmentHistory.includes("IsFracture"),
      },
    }
    return await analysisApiClient.calcTenYearFractureRisk(data)
  }
  console.log(fractureResult)
  return (
    <div className={style.main}>
      <div className={style.riskFactor}>
        <div className={style.item}>
          <div className={style.title}>1. 风险因素（多选项）</div>
          <div className={style.group}>
            <Checkbox
              className={style.check}
              onChange={(e) => {
                setNotRiskFactor(e.target.checked)
                if (e.target.checked) {
                  setRiskFactor([])
                }
              }}
            >
              无
            </Checkbox>
            {plainOptions.map((v, i) => {
              return (
                <Checkbox
                  className={style.check}
                  disabled={notRiskFactor}
                  checked={riskFactor.includes(v.value)}
                  key={i}
                  onChange={(e) => {
                    let list = riskFactor
                    if (e.target.checked) {
                      list.push(v.value)
                    } else {
                      list = list.filter((risk) => risk !== v.value)
                    }
                    setRiskFactor([...list])
                  }}
                >
                  {v.label}
                </Checkbox>
              )
            })}
          </div>
        </div>
        <div className={style.item}>
          <div className={style.title}>3. 治疗史</div>
          <div className={style.group}>
            <CheckboxGroup
              className={style.checkBox}
              options={treatmentOptions}
              onChange={(e) => {
                setTreatmentHistory(e as ("InTreatment" | "IsFracture")[])
              }}
            />
          </div>
        </div>
        <div className={style.item}>
          <div className={style.title}>3. 股骨颈BMD最低区域</div>
          <div className={style.group}>
            {femoralNeckOptions.length === 0 ? (
              <div>暂无</div>
            ) : (
              <Radio.Group
                className={style.radio}
                onChange={(e) => {
                  setFemoralNeck(e.target.value)
                }}
              >
                {femoralNeckOptions.map((v, i) => {
                  return (
                    <Radio key={i} value={v.value} disabled={v.isDisabled}>
                      {v.label}
                      <span className={style.desc}>{v.desc}</span>
                    </Radio>
                  )
                })}
              </Radio.Group>
            )}
          </div>
        </div>
        <div className={style.item}>
          <div className={style.title}>3. 参考人群</div>
          <Select
            className={style.nationality}
            defaultValue={"Yellow"}
            disabled
            options={[
              { label: "中国", value: "Yellow" },
              { label: "欧洲", value: "White" },
              { label: "非洲", value: "Black" },
            ]}
          />
        </div>
      </div>
      <div className={style.btns}>
        <Button
          type="primary"
          className={style.btn}
          size="large"
          onClick={() => analysisFractureRisk()}
        >
          计算
        </Button>
      </div>
      <div className={style.fractureRate}>
        <div className={style.title}>10年骨折概率</div>
        <div className={csn("flex a-center")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>髋关节</div>
            <div className={style.desc}>
              {fractureResult.hipFracture.toFixed(1)}%
            </div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>原发性骨质疏松骨折</div>
            <div className={style.desc}>
              {fractureResult.majorOsteoporotic.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
