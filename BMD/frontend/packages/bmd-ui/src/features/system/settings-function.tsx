import style from "@styles/features/system/settings-function.module.scss"
import { FC, useEffect, useState } from "react"
import { SettingsProtocolTemplate } from "./settings-protocol-template"
import { SettingsAnalysis } from "./settings-analysis"
import { SettingsReport } from "./settings-report"
import csn from "classnames"
import { Button, message } from "antd"
import { systemApiClient } from "@api/system-api"
import { useAtom } from "jotai"
import { FunctionAtom, ProtocolTemplateAtom } from "@atoms/system/system-atom"

export const SettingsFunction: FC<{}> = () => {
  const [functions, setFunctions] = useAtom(FunctionAtom)
  const [protocolTemplate, setProtocolTemplate] = useAtom(ProtocolTemplateAtom)

  const getProtocolTemplate = async () => {
    return await systemApiClient.getFunctional(undefined)
  }

  useEffect(() => {
    getProtocolTemplate()
      .then((data) => {
        setFunctions(data)
        setProtocolTemplate(data.protocolTemplatesSetting)
      })
      .catch((err) => console.log(err))
  }, [])

  const onSave = () => {
    const setFunction = async () => {
      functions.protocolTemplatesSetting = protocolTemplate
      return await systemApiClient.setFunctional(functions)
    }
    setFunction()
      .then(() => message.success("保存成功"))
      .catch((err) => {
        message.error("保存失败")
        console.log(err)
      })
  }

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
        <Button
          type="primary"
          size="large"
          className={style.btn}
          onClick={onSave}
        >
          保存
        </Button>
      </div>
    </div>
  )
}
