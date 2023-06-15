import { FC, Suspense, useState } from "react"
import style from "@styles/pages/management/patient-list.module.scss"
import csn from "classnames"
import { Disk } from "@features/management/disk"
import { PatientTable } from "@features/management/patient-table"
import { PatientRecords } from "@features/management/patient-records"
import { Skeleton } from "antd"


export const PatientList: FC<{}> = () => {
  const [showRecord, setShowRecord] = useState(false)

  return <div className={csn(style.main, "flex")}>
    <div className={csn(style.left)}>
      <Disk />
    </div>
    <div className={csn(style.content, "flex")}>
      <div className={csn(style.item, !showRecord ? style.notShow : "")} >
        <Suspense fallback={
          <div style={{ padding: "2.4rem" }}>
            <Skeleton.Input active style={{ marginRight: "1.6rem" }} />
            <Skeleton.Input active style={{ marginBottom: "1.6rem" }} />
            {[1, 2, 3, 4, 5, 6, 7,].map((v, k) => {
              return <Skeleton.Input block active key={k} style={{ marginBottom: "1.6rem" }} />
            })}
          </div>
        }>
          <PatientTable onShowRecord={() => setShowRecord(true)} />
        </Suspense>
      </div>
      <div className={showRecord ? style.item : "hidden"}>
        <PatientRecords />
      </div>
    </div>
  </div>
}
