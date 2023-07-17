import { Disk } from "@features/management/disk"
import { PatientRecords } from "@features/management/patient-records"
import { PatientTable } from "@features/management/patient-table"
import style from "@styles/pages/management/patient-list.module.scss"
import { Button } from "antd"
import csn from "classnames"
import { FC, useState } from "react"
import { DoubleLeftOutlined, DoubleRightOutlined } from "@ant-design/icons"

export const PatientList: FC<{}> = () => {
  const [open, setOpen] = useState(false)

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
