import style from "@styles/features/system/settings-function.module.scss"
import { FC } from "react"
import { SettingsProtocolTemplate } from "./settings-protocol-template"
import { SettingsAnalysis } from "./settings-analysis"
import { SettingsReport } from "./settings-report"
import csn from "classnames"
import { Button } from "antd"

export const SettingsFunction: FC<{}> = () => {
  const onSave = () => {}
  return (
    <div className={style.main}>
      <div className={style.group}>
        <SettingsProtocolTemplate />
      </div>
      <div className={style.group}>
        <SettingsAnalysis />
      </div>
      <div className={style.group}>
        <SettingsReport />
      </div>
      <div className={csn(style.save, "flex a-center j-end")}>
        <Button type="default" size="large" className={style.btn}>
          取消
        </Button>
        <Button type="primary" size="large" className={style.btn}>
          保存
        </Button>
      </div>
    </div>
  )
}
