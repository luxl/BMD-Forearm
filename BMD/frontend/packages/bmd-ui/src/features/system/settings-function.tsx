import { operatorApiClient } from "@api/operator-api"
import { OperatorListAtom } from "@atoms/user-atom"
import style from "@styles/pages/system/system.module.scss"
import { Button, Form, Input, message } from "antd"
import { FormInstance } from "antd/lib/form/Form"
import { useAtom } from "jotai"
import { FC, useRef } from "react"
import * as uuid from "uuid"

export const SettingsDFunction: FC<{}> = () => {
  return (
    <div className={style.addAdmin}>
      <div className={style.theme}>添加医师</div>
      <div className={style.list}></div>
    </div>
  )
}
