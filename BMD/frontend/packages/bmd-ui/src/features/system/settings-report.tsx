import { FC, useRef, useState } from "react"
import style from "@styles/features/system/settings-function.module.scss"
import csn from "classnames"
import { Button, Input } from "antd"

export const SettingsReport: FC<{}> = () => {
  return (
    <div className={style.report}>
      <div className={csn(style.header, "flex a-center")}>
        <div className={style.title}>检查项目配置</div>
        <Button type="primary" size="large">
          模板设置
        </Button>
      </div>
      <div className={csn(style.path, "flex a-center")}>
        <Input
          className={style.input}
          placeholder="文件保存路径"
          onChange={(e) => {
            console.log(e.target.files)
          }}
        />
      </div>
    </div>
  )
}
