import { FC, useEffect, useMemo, useState } from "react"
import style from "@styles/features/system/settings-function.module.scss"
import csn from "classnames"
import { Checkbox } from "antd"
import { CheckboxValueType } from "antd/es/checkbox/Group"
import { FunctionAtom } from "@atoms/system/system-atom"
import { useAtom } from "jotai"
import { A, D, F, pipe } from "@mobily/ts-belt"
import { P, match } from "ts-pattern"

export const SettingsAnalysis: FC<{}> = () => {
  const [functions, setFunctions] = useAtom(FunctionAtom)
  const [options, setOptions] = useState<{ label: string; value: string }[]>([
    { label: "AHA结果", value: "ahaResult" },
    {
      label: "矫形髋增强分析",
      value: "orthopedicHipEnhancementAnalysis",
    },
    {
      label: "身体成分影像",
      value: "bodyCompositionImaging",
    },
  ])
  const [checkList, setCheckList] = useState<string[]>([])

  useEffect(() => {
    console.log("27", functions)
  }, [functions])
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
  return (
    <div className={style.analysis}>
      <div className={csn(style.header, "flex a-center")}>
        <div className={style.title}>分析设置</div>
      </div>
      <div className={style.list}>
        <Checkbox.Group
          className={style.checkbox}
          options={options}
          value={checkList}
          onChange={onChange}
        />
      </div>
    </div>
  )
}
