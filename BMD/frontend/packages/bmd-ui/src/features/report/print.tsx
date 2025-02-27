import { reportApiClient } from "@api/report-api"
import { systemApiClient } from "@api/system-api"
import {
  CurrentStudyInfoAtom,
  ReportResultAtom,
  ReportTemplateAtom,
} from "@atoms/report/report-atom"
import { SettingOtherAtom } from "@atoms/system/system-atom"
import { A, D, O, pipe } from "@mobily/ts-belt"
import style from "@styles/pages/report/report.module.scss"
import { Spin } from "antd"
import { useAtom, useAtomValue } from "jotai"
import { FC, useEffect, useMemo } from "react"
import { match } from "ts-pattern"
import { PrintHasTZ } from "./print-has-tz"
import { PrintNotTZ } from "./print-not-tz"
import { PrintOriginal } from "./print-original"
import { PrintOther } from "./print-other"

export const ReportTemplate: FC<{
  loading: boolean
  printRef: React.RefObject<HTMLDivElement>
  params: { remarks: string; signature: string }
  studyId: string
  protocolId: string
}> = ({ printRef, params, loading, studyId, protocolId }) => {
  const [reportResult, setReportResult] = useAtom(ReportResultAtom)
  const [template, setTemplate] = useAtom(ReportTemplateAtom)
  const [settingOther, setSettingOther] = useAtom(SettingOtherAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)

  useEffect(() => {
    const getSetting = async () => {
      return await systemApiClient.getSettingOther()
    }
    getSetting()
      .then((data) => {
        setSettingOther(data)
      })
      .catch((err) => console.log(err))
  }, [])

  useEffect(() => {
    const getResult = async () => {
      return await reportApiClient.getReport({ params: { studyId } })
    }
    getResult()
      .then((data) => {
        data.map((s) => {
          setReportResult((prev) =>
            pipe(
              prev,
              D.set(s.scanId, {
                scanId: s.scanId,
                scanType: s.scanType,
                result: JSON.parse(s.result),
              }),
            ),
          )
        })
      })
      .catch((err) => {
        console.log(err.message)
      })
  }, [studyId])

  useEffect(() => {
    if (!protocolId) return
    const getTemplateSetting = async () => {
      return await reportApiClient.getReportTemplate({
        params: { id: protocolId },
      })
    }
    getTemplateSetting()
      .then(setTemplate)
      .catch((err) => console.log(err))
  }, [protocolId])

  return (
    <Spin className={style.spin} size="large" tip="Loading" spinning={loading}>
      <div className={style.reportTemplate} ref={printRef}>
        <PrintOriginal params={params} />
      </div>
    </Spin>
  )
}
