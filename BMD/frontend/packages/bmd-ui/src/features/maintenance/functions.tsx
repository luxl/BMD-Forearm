import style from "@styles/features/maintenance/functions.module.scss"
import { Checkbox, CheckboxProps } from "antd"
import { FC, useState } from "react"

export const Functions: FC<{}> = () => {
  const [qaChecked, setQaChecked] = useState(false)

  const onChange: CheckboxProps["onChange"] = (e) => {
    setQaChecked(e.target.checked)
  }
  return (
    <div className={style.main}>
      <div className={style.group}>
        <div className={style.theme}>质控设置</div>
        <div className={style.item}>
          <Checkbox checked={qaChecked} onChange={onChange}>
            每次检查前必须进行质控
          </Checkbox>
        </div>
      </div>
    </div>
  )
}
