import { patientApiClient } from "@api/patient-api"
import { studyApiClient } from "@api/study-api"
import {
  CurrentPatientInfoAtom,
  CurrentStudyInfoAtom,
} from "@atoms/control/control-atom"
import { Info } from "@features/report/info"
import { Preview } from "@features/report/preview"
import { Template } from "@features/report/template"
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useEffect } from "react"

export const Report: FC<{ studyId: string }> = ({ studyId }) => {
  const [currentPatientInfo, setCurrentPatientInfo] = useAtom(
    CurrentPatientInfoAtom,
  )
  const [currentStudyInfo, setCurrentStudyInfo] = useAtom(CurrentStudyInfoAtom)

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } })
    }
    getStudyItem()
      .then(async (data) => {
        setCurrentStudyInfo(data)
        await patientApiClient
          .getPatient({ params: { id: data.patientId } })
          .then(setCurrentPatientInfo)
          .catch((err) => console.log(err.message))
      })
      .catch((err) => console.log(err.message))
  }, [studyId])

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <Template />
      </div>
      <div className={csn(style.content, "flex a-center")}>
        <div className={csn(style.container, "flex column j-between")}>
          <div className={style.info}>
            <Info />
          </div>
          <div className={style.preview}>
            <Preview />
          </div>
        </div>
        {/* <div className={style.right}>
        <PrintParams />
      </div> */}
      </div>
    </div>
  )
}
