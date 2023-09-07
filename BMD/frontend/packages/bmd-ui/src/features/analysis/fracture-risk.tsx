import style from "@styles/features/analysis/fracture-risk.module.scss"
import { Button, Checkbox, Radio, Select } from "antd"
import { CheckboxValueType } from "antd/es/checkbox/Group"
import { FC, useState } from "react"
import csn from "classnames"
import { studyApiClient } from "@api/study-api"
import {
  AnalysisRiskFactorType,
  AnalysisRiskFactorTypeMapZh,
} from "@atoms/analysis/analysis-atom"

const CheckboxGroup = Checkbox.Group

// 骨折风险
export const FractureRisk: FC<{}> = () => {
  const [plainOptions, setPlainOptions] = useState<AnalysisRiskFactorType[]>([
    "Drink",
    "FamilyHistory",
    "Glucocorticoids",
    "HistoryOfFractures",
    "Osteoporosis",
    "RheumatoidArthritis",
    "Smoke",
  ])
  const [treatmentOptions, setTreatmentOptions] = useState([
    { label: "治疗中", value: "treatmenting" },
    { label: "以前是否骨折（髋关节或脊柱）", value: "isFracture" },
  ])
  const [femoralNeckOptions, setFemoralNeckOptions] = useState([
    { label: "左", value: "left" },
    { label: "右", value: "right" },
    { label: "平均值", value: "average" },
  ])
  const [notRiskFactor, setNotRiskFactor] = useState(false)
  const [riskFactor, setRiskFactor] = useState<CheckboxValueType[]>([])
  const [treatmentHistory, setTreatmentHistory] = useState<CheckboxValueType[]>(
    [],
  )
  const [femoralNeck, setFemoralNeck] = useState()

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
                  checked={riskFactor.includes(v)}
                  key={i}
                  onChange={(e) => {
                    let list = riskFactor
                    if (e.target.checked) {
                      list.push(v)
                    } else {
                      list = list.filter((risk) => risk !== v)
                    }
                    setRiskFactor([...list])
                  }}
                >
                  {AnalysisRiskFactorTypeMapZh[v]}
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
              options={femoralNeckOptions}
              onChange={(e) => setFemoralNeck(e.target.value)}
            />
          </div>
        </div>
        <div className={style.item}>
          <div className={style.title}>3. 参考人群</div>
          <Select
            className={style.select}
            options={[
              { label: "中国", value: "Yellow" },
              { label: "欧洲", value: "White" },
              { label: "非洲", value: "Black" },
            ]}
          />
        </div>
      </div>
      <div className={style.btns}>
        <Button type="primary" className={style.btn}>
          计算
        </Button>
      </div>
      <div className={style.fractureRate}>
        <div className={style.title}>10年骨折概率</div>
        <div className={csn("flex a-center j-between")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>髋关节</div>
            <Select
              className={style.select}
              options={[
                {
                  value: "1",
                  label: "25.9%",
                },
                {
                  value: "2",
                  label: "26.9%",
                },
                {
                  value: "3",
                  label: "27.9%",
                },
              ]}
            />
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>原发性骨质疏松骨折</div>
            <Select
              className={style.select}
              options={[
                {
                  value: "1",
                  label: "25.9%",
                },
                {
                  value: "2",
                  label: "26.9%",
                },
                {
                  value: "3",
                  label: "36.9%",
                },
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
