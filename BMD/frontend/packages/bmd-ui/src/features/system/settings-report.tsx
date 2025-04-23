import { FC, useRef, useState } from "react"
import style from "@styles/features/system/settings-function.module.scss"
import csn from "classnames"
import { Button, Input, message } from "antd"
import { useAtom } from "jotai"
import { FunctionAtom } from "@atoms/system/system-atom"
import { D, pipe } from "@mobily/ts-belt"
import { IsMobileDevice } from "@features/report/preview"

export const SettingsReport: FC<{}> = () => {
  const [functions, setFunctions] = useAtom(FunctionAtom)
  return (
    <div className={style.report}>
      <div className={csn(style.header, "flex a-center")}>
        <div className={style.title}>报告设置</div>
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
        <Button
          type="primary"
          size="large"
          onClick={() => {
            if (IsMobileDevice())
              return message.warning({
                key: "mobile-device",
                content: "移动端不支持选择文件夹",
              })
            window.chrome?.webview.addEventListener("message", (event) => {
              if (event.data.Tag === "Ok") {
                setFunctions((prev) =>
                  pipe(
                    prev,
                    D.set("reportSetting", {
                      id: functions.reportSetting.id,
                      savePath: event.data.Result,
                    }),
                  ),
                )
              } else {
                message.error("选择文件夹失败，请重试")
              }
            })
            // @ts-ignore
            chrome?.webview.postMessage("directory.picker")
          }}
        >
          选择
        </Button>
      </div>
    </div>
  )
}
