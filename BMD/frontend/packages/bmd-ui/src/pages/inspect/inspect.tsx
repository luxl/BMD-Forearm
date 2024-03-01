import { protocolApiClient } from "@api/protocol-api"
import { scanApiClient } from "@api/scan-api"
import {
  CurrentScanIdAtom,
  ProtocolDetailsAtom,
  ScanStatus,
  ScanStatusAtom,
  SelectedScanIdAtom,
  UpdateProtocolByScanAtom,
  getProtocolDetailFromResult,
  resetScanAtom,
} from "@atoms/study/protocol-scan-atom"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { ScanControl } from "@features/inspect/scan-control.tsx"
import { ScanQueue } from "@features/inspect/scan-queue.tsx"
import { StudyInformation } from "@features/inspect/study-information.tsx"
import { A, AD, ADR, AR, D, F, O, pipe } from "@mobily/ts-belt"
import { ScanMode } from "@schema/protocol/scan-schema"
import style from "@styles/pages/inspect/inspect.module.scss"
import { Spin, message } from "antd"
import csn from "classnames"
import { useSetAtom } from "jotai/react"
import { FC, useEffect, useState } from "react"
import { FollowUpImage } from "../../features/inspect/follow-up-image"
import { z } from "zod"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { match } from "ts-pattern"

const ReconStateSchema = z.object({
  Kind: z.enum(["ERROR", "OK"]),
})

export const Inspect: FC<{
  protocolId: string
  studyId: string
  patientId: string
}> = ({ protocolId, studyId, patientId }) => {
  const reset = useSetAtom(resetScanAtom)
  const [spinning, setSpinning] = useState(true)
  const reconState$ = useServerEventsR("recon.state", ReconStateSchema)

  useEffect(() => {
    const s = reconState$.subscribe({
      next(v) {
        match(v)
          .with({ Kind: "ERROR" }, () => {
            message.error("重建失败")
          })
          .otherwise(() => {})
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [reconState$])
  useEffect(() => {
    return () => {
      reset()
      message.destroy()
    }
  }, [])

  const closeSpin = () => {
    setSpinning(false)
  }

  return (
    <Spin size="large" tip="加载中..." spinning={spinning}>
      <div className={csn(style.main, "flex")}>
        <div className={style.left}>
          <StudyInformation studyId={studyId} closeSpin={closeSpin} />
          <div className={csn(style.scan, "scanQueue")}>
            <div className={style.theme}>扫描流程</div>
            <div className={csn(style.dateLine, "dateLine")}>
              <ScanQueue protocolId={protocolId} />
            </div>
          </div>
          {/* <div className={style.params}>
            <ScanParams />
          </div> */}
        </div>
        <div className={style.content}>
          <div className={csn(style.top, "flex")}>
            <div className={style.auxiliary}>
              <PositionAssistance />
            </div>
            <div className={style.followUp}>
              <FollowUpImage patientId={patientId} studyId={studyId} />
            </div>
          </div>
          <div className={csn(style.control, "flex a-center")}>
            <ScanControl
              patientId={patientId}
              studyId={studyId}
              protocolId={protocolId}
            />
          </div>
        </div>
      </div>
    </Spin>
  )
}
