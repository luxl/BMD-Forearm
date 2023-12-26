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

  const isShowMoreFour = useMemo(() => {
    return pipe(
      currentStudyInfo?.protocols,
      O.flatMap((s) => s.flatMap((v) => v.scans)),
      O.flatMap(A.length),
      (s) => (s && s > 4 ? true : false),
    )
  }, [currentStudyInfo, template.is_original])

  const isShowOriginal = useMemo(() => {
    if (template.is_original) {
      return true
    } else {
      return false
    }
  }, [currentStudyInfo, template.is_original])

  const isHasTz = useMemo(() => {
    let list = pipe(
      currentStudyInfo?.protocols,
      O.fromNullable,
      O.map((s) => s.flatMap((v) => v.scans)),
      O.flatMap((s) =>
        s.filter((v) => {
          return match(v?.type)
            .with(
              "LeftHand",
              "RightHand",
              "LeftOrthopedicKnee",
              "RightOrthopedicKnee",
              "LeftOrthopedicHip",
              "RightOrthopedicHip",
              "LateralSpine",
              () => false,
            )
            .otherwise(() => true)
        }),
      ),
    )
    return match(list && list?.length > 0)
      .with(true, () => true)
      .otherwise(() => false)
  }, [currentStudyInfo])

  return (
    <Spin className={style.spin} size="large" tip="Loading" spinning={loading}>
      <div className={style.reportTemplate} ref={printRef}>
        {isShowOriginal ? (
          <PrintOriginal params={params} />
        ) : isShowMoreFour ? (
          <PrintOther params={params} />
        ) : (
          <>
            {isHasTz ? (
              <PrintHasTZ params={params} />
            ) : (
              <PrintNotTZ params={params} />
            )}
          </>
        )}
      </div>
    </Spin>
  )
}
