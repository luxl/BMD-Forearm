import { FunctionAtom } from "@atoms/system/system-atom"
import { A, F, pipe } from "@mobily/ts-belt"
import style from "@styles/features/system/settings-function.module.scss"
import { Checkbox, Radio } from "antd"
import { CheckboxValueType } from "antd/es/checkbox/Group"
import { RadioChangeEvent } from "antd/lib"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"

export const SettingsAnalysis: FC<{}> = () => {
  const [functions, setFunctions] = useAtom(FunctionAtom)
  const [checkList, setCheckList] = useState<string[]>([])
  const [checkParams, setCheckParams] = useState<string>("chinese_2023")
  const [options, setOptions] = useState<{ label: string; value: string }[]>([
    // { label: "AHA结果", value: "ahaResult" },
    // {
    //   label: "矫形髋增强分析",
    //   value: "orthopedicHipEnhancementAnalysis",
    // },
    {
      label: "身体成分影像",
      value: "bodyCompositionImaging",
    },
  ])
  const [paramsOptions, setParamsOptions] = useState<
    { label: string; value: string; disabled?: boolean }[]
  >([
    {
      label: "中国人数据库2023",
      value: "chinese_2023",
    },
    {
      label: "亚洲人数据库",
      value: "def_asia",
    },
    {
      label: "欧美人数据库",
      value: "def_american-european",
      disabled: true,
    },
    {
      label: "中东人数据库",
      value: "def_africa",
      disabled: true,
    },
  ])

  useEffect(() => {
    let list: string[] = []
    if (functions && functions.analyzeSetting) {
      if (functions.analyzeSetting.bodyCompositionImaging) {
        list.push("bodyCompositionImaging")
      }
      if (functions.analyzeSetting.orthopedicHipEnhancementAnalysis) {
        list.push("orthopedicHipEnhancementAnalysis")
      }
      if (functions.analyzeSetting.ahaResult) {
        list.push("ahaResult")
      }
      list = pipe(list, A.union([] as string[]), F.toMutable)
      setCheckList(list)
      setCheckParams(functions.analyzeSetting.raceDataset)
    }
  }, [functions.analyzeSetting])

  const onChange = (checkedValues: CheckboxValueType[]) => {
    match(checkedValues.includes("ahaResult"))
      .with(true, () => {
        functions.analyzeSetting.ahaResult = true
      })
      .otherwise(() => (functions.analyzeSetting.ahaResult = false))
    match(checkedValues.includes("orthopedicHipEnhancementAnalysis"))
      .with(true, () => {
        functions.analyzeSetting.orthopedicHipEnhancementAnalysis = true
      })
      .otherwise(
        () =>
          (functions.analyzeSetting.orthopedicHipEnhancementAnalysis = false),
      )
    match(checkedValues.includes("bodyCompositionImaging"))
      .with(true, () => {
        functions.analyzeSetting.bodyCompositionImaging = true
      })
      .otherwise(
        () => (functions.analyzeSetting.bodyCompositionImaging = false),
      )
    setCheckList(checkedValues as string[])
    setFunctions(functions)
  }
  const onParamsChange = (e: RadioChangeEvent) => {
    functions.analyzeSetting.raceDataset = e.target.value
    setCheckParams(e.target.value)
  }
  return (
    <div className={style.analysis}>
      <div className={csn(style.header, "flex a-center")}>
        <div className={style.title}>分析设置</div>
      </div>
      <div className={style.list}>
        <div className={style.theme}>高级分析功能</div>
        <Checkbox.Group
          className={style.checkbox}
          options={options}
          value={checkList}
          onChange={onChange}
        />
      </div>
      <div className={style.list}>
        <div className={style.theme}>参考数据库</div>
        <Radio.Group
          className={style.checkbox}
          options={paramsOptions}
          value={checkParams}
          onChange={onParamsChange}
        />
      </div>
    </div>
  )
}
