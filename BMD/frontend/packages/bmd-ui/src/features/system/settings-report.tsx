import { FC, useRef, useState } from "react"
import style from "@styles/features/system/settings-function.module.scss"
import csn from "classnames"
import { Button, Input } from "antd"
import { useAtom } from "jotai"
import { FunctionAtom } from "@atoms/system/system-atom"
import { D, pipe } from "@mobily/ts-belt"

export const SettingsReport: FC<{}> = () => {
  const [functions, setFunctions] = useAtom(FunctionAtom)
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
          value={
            functions && functions.reportSetting
              ? functions.reportSetting.savePath + ""
              : ""
          }
          onChange={(e) => {
            setFunctions((prev) =>
              pipe(
                prev,
                D.set("reportSetting", {
                  id: functions.reportSetting.id,
                  savePath: e.target.value,
                }),
              ),
            )
          }}
        />
      </div>
    </div>
  )
}
