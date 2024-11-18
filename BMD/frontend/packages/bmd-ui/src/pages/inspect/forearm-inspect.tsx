import { CloseCircleFilled } from "@ant-design/icons"
import {
  CurrentScanIdAtom,
  ProtocolDetailsAtom,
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
import { protocolApiClient } from "@api/protocol-api"
import { scanApiClient } from "@api/scan-api"
import { systemApiClient } from "@api/system-api"
import { deepEqual } from "fast-equals"
import { match } from "ts-pattern"
import { FollowUpImage } from "../../features/inspect/follow-up-image"

export const ForearmInspect: FC<{
  protocolId: string
  studyId: string
  patientId: string
}> = ({ protocolId, studyId, patientId }) => {
  const reset = useSetAtom(resetScanAtom)
  const [spinning, setSpinning] = useState(true)
  const [selectedScanId, setSelectedScanId] = useAtom(SelectedScanIdAtom)
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [protocolDetails, setProtocolDetails] = useAtom(ProtocolDetailsAtom)
  const [scanModes, setScanModes] = useState<Record<string, ScanMode[]>>(
    D.makeEmpty,
  )
  const updateProtocolByScan = useSetAtom(UpdateProtocolByScanAtom)

  useEffect(() => {
    setProtocolDetails(ADR.makeLoading)
    const q = AR.make(
      protocolApiClient.getProtocolDetail({ params: { id: protocolId } }),
    )
    q.then((r) => {
      setProtocolDetails(AD.Complete(r))
    })
  }, [protocolId])

  const scan = pipe(
    getProtocolDetailFromResult(protocolDetails),
    O.flatMap((p) =>
      pipe(
        p.scans,
        A.find((s) => s.scan.id === selectedScanId),
        O.map((s) => s.scan),
      ),
    ),
  )

  useEffect(() => {
    if (!selectedScanId) return
    const getScanModes = async () => {
      return await scanApiClient.getScanMode({
        params: { scanId: selectedScanId },
      })
    }
    getScanModes()
      .then((data) => {
        setScanModes(D.set(selectedScanId, data))
        pipe(
          scan,
          O.match((s) => {
            const defaults = pipe(
              data,
              O.flatMap((s) =>
                s.length > 1 ? s.filter((v) => v.name === "Normal") : s,
              ),
              O.flatMap(A.head),
            )
            s.scanMode = pipe(
              O.fromNullable(s.scanMode),
              O.getWithDefault(O.toNullable(defaults)),
            )
            match(s.scanType)
              .with("SmallAnimal", () => {
                match(s.scanMode?.name)
                  .with("Thin", () => {
                    s.scanLengthMm = 75.8
                    s.scanWidthMm = 25.0
                  })
                  .with("Normal", () => {
                    s.scanLengthMm = 101.1
                    s.scanWidthMm = 40.0
                  })
                  .with("Fat", () => {
                    s.scanLengthMm = 184.7
                    s.scanWidthMm = 65.3
                  })
                  .otherwise(() => "")
              })
              .otherwise(() => {})
            if (deepEqual(s, protocolDetails)) return
            updateProtocolByScan(s)
            console.log(s)
          }, F.ignore),
        )
      })
      .catch((err) => console.log(err.message))
  }, [selectedScanId, scan])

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
    // systemApiClient.turnOnLed(undefined).catch((err) => {
    //   message.error({ content: "打开LED失败", key: "camera" })
    //   console.log(err)
    // })
    return () => {
      // systemApiClient.turnOffLed(undefined).catch((err) => {
      //   message.error({ content: "关闭LED失败", key: "camera" })
      //   console.log(err)
      // })
      reset()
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
