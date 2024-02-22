import { systemApiClient } from "@api/system-api"
import { QaFunctionsSettings } from "@atoms/system/system-atom"
import style from "@styles/features/maintenance/functions.module.scss"
import { Checkbox, CheckboxProps, message } from "antd"
import { useAtom } from "jotai"
import { FC, useEffect, useState } from "react"

export const Functions: FC<{}> = () => {
  const [qaChecked, setQaChecked] = useState(false)
  const [, setFunctionSettings] = useAtom(QaFunctionsSettings)

  useEffect(() => {
    const getFunctions = async () => {
      return await systemApiClient.getFunctionalSettings()
    }
    getFunctions()
      .then((data) => {
        setFunctionSettings(data)
        setQaChecked(data.functionalSettings.enforceQaDaily)
      })
      .catch(console.log)
  }, [])

  const onChange: CheckboxProps["onChange"] = (e) => {
    const set = async () => {
      return await systemApiClient.putFunctionalSettings({
        functionalSettings: {
          enforceQaDaily: e.target.checked,
        },
      })
    }
    set()
      .then(() => {
        setQaChecked(e.target.checked)
        setFunctionSettings({
          functionalSettings: {
            enforceQaDaily: e.target.checked,
          },
        })
        message.success("修改成功")
      })
      .catch((err) => {
        message.error("修改失败，请重试")
      })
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
