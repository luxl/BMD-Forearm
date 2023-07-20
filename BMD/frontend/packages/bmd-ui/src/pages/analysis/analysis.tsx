import { protocolApiClient } from "@api/protocol-api"
import {
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
} from "@atoms/analysis/analysis-atom"
import { CurrentAnalysis } from "@features/analysis/current-analysis"
import { CurrentImage } from "@features/analysis/current-image"
import { Params } from "@features/analysis/params"
import { RoiTools } from "@features/analysis/roi-tools"
import { ScanStepItem, StepLine } from "@features/inspect/scan-queue"
import { StudyInformation } from "@features/inspect/study-information"
import { A, F, O, pipe } from "@mobily/ts-belt"
import { ProtocolItem } from "@schema/protocol/protocol-schema"
import { ScanItem } from "@schema/protocol/scan-schema"
import style from "@styles/pages/analysis/create-analysis.module.scss"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"

export const Analysis: FC<{ studyId: string; protocolId: string }> = ({
  studyId,
  protocolId,
}) => {
  const [protocolDetail, setProtocolDetail] = useState<ProtocolItem>()
  const [currentScanId, setCurrentScanId] = useAtom(CurrentAnalysisScanIdAtom)
  const [currentScanType, setCurrentScanType] = useAtom(
    CurrentAnalysisScanTypeAtom,
  )

  useEffect(() => {
    const getProtocolDetail = async () => {
      return await protocolApiClient.getProtocolDetail({
        params: { id: protocolId },
      })
    }
    getProtocolDetail()
      .then((data) => {
        setProtocolDetail(data)
        const currentScanId = pipe(
          data,
          O.fromNullable,
          O.flatMap((s) => s.scans),
          O.flatMap(A.head),
          O.map((s) => s.scan.id),
          O.getWithDefault(""),
          F.toMutable,
        )
        const currentScanType = pipe(
          data,
          O.fromNullable,
          O.flatMap((s) => s.scans),
          O.flatMap(A.head),
          O.map((s) => s.scan.scanType || ""),
          O.getWithDefault(""),
          F.toMutable,
        )
        setCurrentScanId(currentScanId)
        setCurrentScanType(currentScanType)
      })
      .catch((err) => console.log(err.message))
  }, [])

  const stepList = useMemo(() => {
    return pipe(
      protocolDetail,
      O.fromNullable,
      O.flatMap((s) =>
        s.scans.map((v) => ({
          id: v.scan.id,
          type: v.scan.scanType,
          title: v.scan?.name + "",
          status: "created" as "success" | "pending" | "created",
          isLine: false,
          isCurrent: v.scan.id === currentScanId ? true : false,
        })),
      ),
      O.getWithDefault([] as any),
      A.deepFlat,
      F.toMutable,
    )
  }, [protocolId, protocolDetail, currentScanId])

  const scan = useMemo(() => {
    return pipe(
      protocolDetail,
      O.fromNullable,
      O.flatMap((p) =>
        pipe(
          p.scans,
          A.find((s) => s.scan.id === currentScanId),
          O.map((s) => s.scan),
        ),
      ),
      F.toMutable,
    )
  }, [protocolDetail, currentScanId])

  return (
    <div className={csn(style.main, "flex")}>
      <div className={csn(style.left, "flex column")}>
        <StudyInformation studyId={studyId} />
        <div className={style.imageList}>
          <div className={style.theme}>影像列表</div>
          <div className={style.step}>
            <StepLine
              stepList={stepList as ScanStepItem[]}
              isShowStatus={false}
              onSelect={(id) => setCurrentScanId(id)}
              onSelectType={(type) => setCurrentScanType(type)}
            />
          </div>
        </div>
        <div className={style.params}>
          <Params scan={scan as ScanItem} />
        </div>
      </div>
      <div className={style.content}>
        <div className={csn(style.top, "flex a-center")}>
          <div className={style.auxiliary}>
            <CurrentImage scanId={currentScanId} />
          </div>
          <div className={style.followUp}>
            <CurrentAnalysis studyId={studyId} protocolId={protocolId} />
          </div>
        </div>
        <div className={style.control}>
          <RoiTools studyId={studyId} />
        </div>
      </div>
    </div>
  )
}
