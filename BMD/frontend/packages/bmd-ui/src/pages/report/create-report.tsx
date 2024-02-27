import { patientApiClient } from "@api/patient-api"
import { studyApiClient } from "@api/study-api"
import {
  CurrentPatientInfoAtom,
  CurrentStudyInfoAtom,
  ReportResultAtom,
} from "@atoms/report/report-atom"
import { ForearmTemplate } from "@features/report/forearm-template"
import { PatientInfo } from "@features/report/info"
import { Preview } from "@features/report/preview"
import { A, F, O, pipe } from "@mobily/ts-belt"
import style from "@styles/pages/report/report.module.scss"
import { Spin, message } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"

export const Report: FC<{ studyId: string }> = ({ studyId }) => {
  const [currentPatientInfo, setCurrentPatientInfo] = useAtom(
    CurrentPatientInfoAtom,
  )
  const [currentStudyInfo, setCurrentStudyInfo] = useAtom(CurrentStudyInfoAtom)
  const setReportResult = useSetAtom(ReportResultAtom)
  const [spinning, setSpinning] = useState(true)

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
        setSpinning(false)
      })
      .catch((err) => console.log(err.message))
  }, [studyId])

  const type = useMemo(() => {
    return pipe(
      currentStudyInfo,
      O.fromNullable,
      O.flatMap((s) => s.protocols),
      O.flatMap((s) => s.flatMap((v) => v.scans)),
      O.flatMap((s) => s.flatMap((v) => v?.type)),
      O.filter((s) => s !== null && s !== undefined),
    )
  }, [currentStudyInfo])

  const protocolNames = useMemo(() => {
    return pipe(
      currentStudyInfo,
      O.fromNullable,
      O.flatMap((s) => s.protocols),
      O.flatMap((s) => s.flatMap((v) => v.protocolName)),
      O.map(A.join("")),
      F.toMutable,
    )
  }, [currentStudyInfo])

  const protocolId = useMemo(() => {
    return pipe(
      currentStudyInfo,
      O.fromNullable,
      O.flatMap((s) => s.protocols),
      O.flatMap(A.head),
      O.flatMap((s) => s.protocolId),
      F.toMutable,
    )
  }, [currentStudyInfo])

  useEffect(() => {
    return () => {
      setReportResult({})
      message.destroy()
    }
  }, [])

  return (
    <Spin size="large" tip="加载中..." spinning={spinning}>
      <div className={csn(style.main, "flex a-center")}>
        <div className={style.left}>
          <div className={style.info}>
            <PatientInfo />
          </div>
          <ForearmTemplate
            type={type ? type.join("") : ""}
            protocolNames={protocolNames || ""}
          />
        </div>
        <div className={csn(style.content)}>
          <div className={style.preview}>
            <Preview studyId={studyId} protocolId={protocolId || ""} />
          </div>
        </div>
      </div>
    </Spin>
  )
}
