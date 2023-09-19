import { patientApiClient } from "@api/patient-api"
import { studyApiClient } from "@api/study-api"
import style from "@styles/features/analysis/fracture-risk.module.scss"
import { Button, Checkbox, Radio, Select, message } from "antd"
import { CheckboxValueType } from "antd/es/checkbox/Group"
import csn from "classnames"
import { FC, useEffect, useState } from "react"

const CheckboxGroup = Checkbox.Group

const plainOptions = [
  { value: "chronicAlcoholism", label: "饮酒(每日三个单位以上)" },
  { value: "FamilyHistory", label: "家族史(父母关节骨折)" },
  { value: "Glucocorticoids", label: "糖皮质激素使用史(长期)" },
  { value: "HistoryOfFractures", label: "骨折史（成人）" },
  { value: "Osteoporosis", label: "继发性骨质疏松症" },
  { value: "RheumatoidArthritis", label: "类风湿性关节炎" },
  { value: "excessiveSmoking", label: "吸烟者（目前吸烟者）" },
]

const treatmentOptions = [
  { label: "治疗中", value: "treatmenting" },
  { label: "以前是否骨折（髋关节或脊柱）", value: "isFracture" },
]

const femoralNeckOptions = [
  { label: "左", value: "left", desc: "0.891 g/cm²" },
  { label: "右", value: "right", desc: "0.788 g/cm²" },
  { label: "平均值", value: "average", desc: "0.840 g/cm²" },
]

// 骨折风险
export const FractureRisk: FC<{ studyId: string }> = ({ studyId }) => {
  const [femoralNeck, setFemoralNeck] = useState()
  const [notRiskFactor, setNotRiskFactor] = useState(false)
  const [riskFactor, setRiskFactor] = useState<CheckboxValueType[]>([])
  const [treatmentHistory, setTreatmentHistory] = useState<CheckboxValueType[]>(
    [],
  )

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
              riskFactor.push("excessiveSmoking")
            }
            if (data.riskFactor?.chronicAlcoholism) {
              riskFactor.push("chronicAlcoholism")
            }
            setRiskFactor([...riskFactor])
          })
          .catch((err) => console.log(err.message))
      })
      .catch((err) => console.log(err.message))
  }, [studyId])

  const analysisFractureRisk = () => {
    message.open({
      key: "analysis-fracture-risk-loading",
      type: "loading",
      content: "正在计算中",
      duration: 0,
    })
    setTimeout(() => {
      message.destroy("analysis-fracture-risk-loading")
    }, 3000)
  }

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
              onChange={setTreatmentHistory}
            />
          </div>
        </div>
        <div className={style.item}>
          <div className={style.title}>3. 股骨颈BMD最低区域</div>
          <div className={style.group}>
            <Radio.Group
              className={style.radio}
              onChange={(e) => setFemoralNeck(e.target.value)}
            >
              {femoralNeckOptions.map((v, i) => {
                return (
                  <Radio key={i} value={v.value}>
                    {v.label}
                    <span className={style.desc}>{v.desc}</span>
                  </Radio>
                )
              })}
            </Radio.Group>
          </div>
        </div>
        <div className={style.item}>
          <div className={style.title}>3. 参考人群</div>
          <Select
            className={style.nationality}
            defaultValue={"Yellow"}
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
            <div className={style.desc}>25.9%</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>原发性骨质疏松骨折</div>
            <div className={style.desc}>25.9%</div>
          </div>
        </div>
      </div>
    </div>
  )
}
