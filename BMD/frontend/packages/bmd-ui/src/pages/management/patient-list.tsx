import { FC, useState } from "react"
import style from "@styles/pages/management/patient-list.module.scss"
import csn from "classnames"
import { Disk } from "@features/management/disk"
import { PatientTable } from "@features/management/patient-table"
import { PatientRecords } from "@features/management/patient-records"


export const PatientList: FC<{}> = () => {
  const [showRecord, setShowRecord] = useState(false)

  return <div className={csn(style.main, "flex")}>
    <div className={csn(style.left)}>
      <Disk />
    </div>
    <div className={csn(style.content, "flex")}>
      <div className={csn(style.item, !showRecord ? style.notShow : "")} >
        <PatientTable onShowRecord={() => setShowRecord(true)} />
      </div>
      <div className={showRecord ? style.item : "hidden"}>
        <PatientRecords />
      </div>
    </div>
  </div>
}
