import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom"
import { Disk } from "@features/management/disk"
import { PatientRecords } from "@features/management/patient-records"
import { PatientTable } from "@features/management/patient-table"
import style from "@styles/pages/management/patient-list.module.scss"
import csn from "classnames"
import { useAtom } from "jotai/react"
import { FC } from "react"


export const PatientList: FC<{}> = () => {
  const [selectedPatientIds, setSelectedPatientIds] = useAtom(SelectedPatientStudyAtom)

  return <div className={csn(style.main, "flex")}>
    <div className={csn(style.left)}>
      <Disk />
    </div>
    <div className={csn(style.content, "flex")}>
      <div className={csn(style.item, !selectedPatientIds?.patient_id ? style.notShow : "")} >
        <PatientTable />
      </div>
      <div className={selectedPatientIds?.patient_id ? style.item : "hidden"}>
        <PatientRecords />
      </div>
    </div>
  </div>
}
