import { Disk } from "@features/management/disk"
import { PatientRecords } from "@features/management/patient-records"
import { PatientTable } from "@features/management/patient-table"
import style from "@styles/pages/management/patient-list.module.scss"
import csn from "classnames"
import { FC } from "react"


export const PatientList: FC<{}> = () => {

  return <div className={csn(style.main, "flex")}>
    <div className={csn(style.left)}>
      <Disk />
    </div>
    <div className={csn(style.content, "flex")}>
      <div className={csn(style.item,)} >
        <PatientTable />
      </div>
      <div className={style.item}>
        <PatientRecords />
      </div>
    </div>
  </div>
}
