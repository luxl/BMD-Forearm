import { resetScanAtom } from "@atoms/study/protocol-scan-atom"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { ScanControl } from "@features/inspect/scan-control.tsx"
import { ScanParams } from "@features/inspect/scan-params.tsx"
import { ScanQueue } from "@features/inspect/scan-queue.tsx"
import { StudyInformation } from "@features/inspect/study-information.tsx"
import style from "@styles/pages/inspect/inspect.module.scss"
import csn from "classnames"
import { useSetAtom } from "jotai/react"
import { FC, useEffect, useState } from "react"
import { FollowUpImage } from "../../features/inspect/follow-up-image"
import { Button, Modal, Spin, message } from "antd"
import { CloseCircleFilled } from "@ant-design/icons"
import { useDeviceStatusR } from "src/signalr/device-status-hook"
import { match } from "ts-pattern"

export const Inspect: FC<{
  protocolId: string
  studyId: string
  patientId: string
}> = ({ protocolId, studyId, patientId }) => {
  const reset = useSetAtom(resetScanAtom)
  const [spinning, setSpinning] = useState(true)
  const [open, setOpen] = useState(false)
  const status$ = useDeviceStatusR()

  useEffect(() => {
    const s = status$.subscribe({
      next(v) {
        match(v.Machine?.MachineState)
          .with("emergency_stop", () => {
            setOpen(true)
          })
          .otherwise(() => {
            if (open) setOpen(false)
          })
      },
    })

    return () => {
      s.unsubscribe()
    }
  }, [status$])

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
          <div className={style.scan}>
            <div className={style.theme}>扫描队列</div>
            <div className={style.dateLine}>
              <ScanQueue protocolId={protocolId} />
            </div>
          </div>
          <div className={style.params}>
            <ScanParams />
          </div>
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
