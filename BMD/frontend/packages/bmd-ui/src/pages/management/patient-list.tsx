import { DoubleLeftOutlined, DoubleRightOutlined } from "@ant-design/icons"
import { operatorApiClient } from "@api/operator-api"
import { systemApiClient } from "@api/system-api"
import { ActivationStatusAtom } from "@atoms/maintenance/maintenance-atom"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom"
import { QaFunctionsSettings } from "@atoms/system/system-atom"
import { OperatorListAtom } from "@atoms/user-atom"
import { Disk } from "@features/management/disk"
import { PatientRecords } from "@features/management/patient-records"
import { PatientTable } from "@features/management/patient-table"
import { O } from "@mobily/ts-belt"
import style from "@styles/pages/management/patient-list.module.scss"
import { usePrevious } from "ahooks"
import { Button, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useState } from "react"

export const PatientList: FC<{}> = () => {
  const [open, setOpen] = useState(false)
  const [operatorList, setOperatorList] = useAtom(OperatorListAtom)
  const [, setFunctionSettings] = useAtom(QaFunctionsSettings)
  const activationStatus = useAtomValue(ActivationStatusAtom)

  useEffect(() => {
    if (!activationStatus.expirationTime) return
    let curr = DateTime.fromISO(activationStatus.expirationTime.toString())
    let now = DateTime.now()
    let diff = curr.diff(now, "days").days
    if (diff > 0 && diff < 8) {
      message.warning({
        content:
          "骨密度仪到期时间还有" +
          Math.floor(diff) +
          "天，请尽快联系售后工程师",
        duration: 3.5,
      })
    }
  }, [activationStatus])

  useEffect(() => {
    if (operatorList.length === 0) {
      getOperators()
    }
    const getFunctions = async () => {
      return await systemApiClient.getFunctionalSettings()
    }
    getFunctions()
      .then((data) => {
        setFunctionSettings(data)
      })
      .catch(console.log)
    return () => {
      message.destroy()
    }
  }, [])

  const getOperators = () => {
    if (operatorList.length > 0) return
    // 获取医师列表
    const getOperatorList = async () => {
      return await operatorApiClient.getOperatorList()
    }
    getOperatorList()
      .then(setOperatorList)
      .catch((err) => console.log(err.message))
  }

  return (
    <div className={csn(style.main, "flex")}>
      <div className={csn(style.left, open ? "" : style.hidden)}>
        <Disk />
      </div>
      <div className={csn(style.content, "flex")}>
        <div className={csn(style.item)}>
          <PatientTable open={open} />
        </div>
        <div className={style.item}>
          <PatientRecords />
        </div>
      </div>
      <Button
        className={csn(style.btn, open ? style.open : style.close)}
        onClick={() => setOpen(!open)}
      >
        {open ? <DoubleLeftOutlined /> : <DoubleRightOutlined />}
      </Button>
    </div>
  )
}
