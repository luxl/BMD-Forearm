import { systemApiClient } from "@api/system-api"
import {
  FunctionAtom,
  ProtocolTemplateAtom,
  RefreshAtom,
} from "@atoms/system/system-atom"
import style from "@styles/features/system/settings-function.module.scss"
import { Button, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { FC, useEffect } from "react"
import { SettingsAnalysis } from "./settings-analysis"
import { SettingsProtocolTemplate } from "./settings-protocol-template"
import { SettingsReport } from "./settings-report"

export const SettingsFunction: FC<{}> = () => {
  const [functions, setFunctions] = useAtom(FunctionAtom)
  const [protocolTemplate, setProtocolTemplate] = useAtom(ProtocolTemplateAtom)
  const refresh = useAtomValue(RefreshAtom)

  const getProtocolTemplate = async () => {
    return await systemApiClient.getFunctional(undefined)
  }

  useEffect(() => {
    getProtocolTemplate()
      .then((data) => {
        console.log("28", data)
        setFunctions(data)
        setProtocolTemplate(data.protocolTemplatesSetting)
      })
      .catch((err) => console.log(err))
  }, [refresh])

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

  const onReset = () => {
    getProtocolTemplate()
      .then((data) => {
        setFunctions(data)
        setProtocolTemplate(data.protocolTemplatesSetting)
      })
      .catch((err) => console.log(err))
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
        <Button
          type="default"
          size="large"
          className={style.btn}
          onClick={onReset}
        >
          重置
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
