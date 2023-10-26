import { FC } from "react"
import style from "@styles/features/system/settings-function.module.scss"
import csn from "classnames"
import { Checkbox } from "antd"
import { CheckboxValueType } from "antd/es/checkbox/Group"

export const SettingsAnalysis: FC<{}> = () => {
  const options = [
    { label: "Apple", value: "Apple" },
    { label: "Pear", value: "Pear" },
    { label: "Orange", value: "Orange" },
  ]
  const onChange = (checkedValues: CheckboxValueType[]) => {
    console.log("checked = ", checkedValues)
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
          defaultValue={["Apple"]}
          onChange={onChange}
        />
      </div>
    </div>
  )
}
