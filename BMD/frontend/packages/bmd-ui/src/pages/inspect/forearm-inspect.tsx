import { CloseCircleFilled } from "@ant-design/icons"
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
import { ForearmScanQueue } from "@features/inspect/forearm-scan-queue"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { ScanControl } from "@features/inspect/scan-control.tsx"
import { StudyInformation } from "@features/inspect/study-information.tsx"
import { A, AD, ADR, AR, D, F, O, pipe } from "@mobily/ts-belt"
import { ScanMode } from "@schema/protocol/scan-schema"
import style from "@styles/pages/inspect/forearm-inspect.module.scss"
import { Modal, Spin, message } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai/react"
import { FC, useEffect, useState } from "react"
// import { useDeviceStatusR } from "src/signalr/device-status-hook"
import { P, match } from "ts-pattern"
import { FollowUpImage } from "../../features/inspect/follow-up-image"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { z } from "zod"

const ReconStateSchema = z.object({
  Kind: z.enum(["ERROR", "OK"]),
})

export const ForearmInspect: FC<{
  protocolId: string
  studyId: string
  patientId: string
}> = ({ protocolId, studyId, patientId }) => {
  const reset = useSetAtom(resetScanAtom)
  const [spinning, setSpinning] = useState(true)
  const [selectedScanId, setSelectedScanId] = useAtom(SelectedScanIdAtom)
  const [allScanStatus, setAllScanStatus] = useAtom(ScanStatusAtom)
  const [protocolDetailsInit, setProtocolDetailInit] = useState(false)
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [protocolDetails, setProtocolDetails] = useAtom(ProtocolDetailsAtom)
  const [scanModes, setScanModes] = useState<Record<string, ScanMode[]>>(
    D.makeEmpty,
  )
  const updateProtocolByScan = useSetAtom(UpdateProtocolByScanAtom)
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
    setProtocolDetails(ADR.makeLoading)
    const q = AR.make(
      protocolApiClient.getProtocolDetail({ params: { id: protocolId } }),
    )
    q.then((r) => {
      setProtocolDetails(AD.Complete(r))
    })
  }, [protocolId, setProtocolDetails])

  // init scan status
  useEffect(() => {
    // if param is already init, do not change status anymore
    if (protocolDetailsInit) {
      return
    }
    match(protocolDetails)
      .with(ADR.CompleteOk(P.select()), (p) => {
        const scanStatusArray = pipe(
          p.scans,
          A.map((s) => [s.scan.id, "locating"] as [string, ScanStatus]),
        )
        const status = pipe(scanStatusArray, D.fromPairs)
        setAllScanStatus(status)
        setProtocolDetailInit(true)
        // set the entry current-scan-id and select-scan-id, they are the same at the beginning
        const firstNotStartOrScanningId = pipe(
          scanStatusArray,
          A.find((s) => s[1] === "locating"),
          O.getWithDefault<[string, ScanStatus]>(["", "locating"]),
          (p) => p[0],
        )
        setCurrentScanId(firstNotStartOrScanningId)
        setSelectedScanId(firstNotStartOrScanningId)
      })
      .otherwise(() => {})
  }, [protocolDetails, protocolDetailsInit, setAllScanStatus])

  useEffect(() => {
    match(protocolDetails)
      .with(ADR.CompleteError(P.select()), (e) => {
        message.error("获取扫描信息失败")
        console.error("error when get protocol-details", e)
      })
      .otherwise(F.ignore)
  }, [protocolDetails])

  useEffect(() => {
    // do not query mode if selectedScanId is empty
    if (!selectedScanId || selectedScanId === "") return
    const modeExist = pipe(scanModes, D.get(selectedScanId), O.isSome)
    if (modeExist) {
      return
    }
    const getScanModes = async () => {
      return await scanApiClient.getScanMode({
        params: { scanId: selectedScanId },
      })
    }
    getScanModes()
      .then((data) => {
        setScanModes(D.set(selectedScanId, data))
      })
      .catch((err) => console.log(err.message))
  }, [selectedScanId, scanModes])

  useEffect(() => {
    pipe(
      scan,
      O.match((s) => {
        const defaultMode = pipe(
          scanModes,
          D.get(selectedScanId),
          O.flatMap(A.head),
        )
        s.scanMode = pipe(
          O.fromNullable(s.scanMode),
          O.getWithDefault(O.toNullable(defaultMode)),
        )
        updateProtocolByScan({ ...s })
        return s
      }, F.ignore),
    )
  }, [scanModes, selectedScanId])

  const scan = pipe(
    getProtocolDetailFromResult(protocolDetails),
    O.flatMap((p) =>
      pipe(
        p.scans,
        A.find((s) => s.scan.id === currentScanId),
        O.map((s) => s.scan),
      ),
    ),
  )
  const [open, setOpen] = useState(false)
  // const status$ = useDeviceStatusR()

  // useEffect(() => {
  //   const s = status$.subscribe({
  //     next(v) {
  //       match(v.Machine?.MachineState)
  //         .with("emergency_stop", () => {
  //           setOpen(true)
  //         })
  //         .otherwise(() => {
  //           if (open) setOpen(false)
  //         })
  //     },
  //   })

  //   return () => {
  //     s.unsubscribe()
  //   }
  // }, [status$])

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
              <ForearmScanQueue protocolId={protocolId} />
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
      <Modal
        title=""
        width={560}
        className={csn(style.modal)}
        open={open}
        centered
        closeIcon={false}
        cancelText={null}
        footer={null}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <CloseCircleFilled className={style.icon} />
          <div className={style.title}>紧急停止</div>
          <div className={style.desc}>
            您已触发紧急停止操作，请确认机械和人员安全
          </div>
        </div>
      </Modal>
    </Spin>
  )
}
