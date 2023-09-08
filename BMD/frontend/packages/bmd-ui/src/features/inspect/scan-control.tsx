import { FC, useMemo, useState } from "react"
import style from "@styles/features/inspect/check-control.module.scss"
import csn from "classnames"
import { ScanStatusIndicator } from "./checking-control/scan-status-indicator.tsx"
import { ExposureStatusWatcher } from "./checking-control/exposure-status-watcher.tsx"
import { BedArm } from "./checking-control/bed-arm"
import { ControlBtns } from "./checking-control/control-btns"
import { Button, Checkbox, Popconfirm, message } from "antd"
import { useAtom, useAtomValue } from "jotai"
import {
  CurrentScanIdAtom,
  ScanStatusAtom,
} from "@atoms/study/protocol-scan-atom"
import { match } from "ts-pattern"
import { useLocation } from "wouter"
import { patientApiClient } from "@api/patient-api"
import { RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms"
import { useSetAtom } from "jotai"
import { studyApiClient } from "@api/study-api"
import { scanFlowApiClient } from "@api/scan-flow"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom.ts"

export const ScanControl: FC<{
  patientId: string
  studyId: string
  protocolId: string
}> = ({ patientId, studyId, protocolId }) => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(ScanStatusAtom)
  const [location, setLocation] = useLocation()
  const refresh = useSetAtom(RefreshImageManagementPageAtom)
  const [agreeAnalysis, setAgreeAnalysis] = useState(false)

  const isScanning = useMemo(() => {
    return match([scanStatus[currentScanId]])
      .with(["scanning"], () => {
        return true
      })
      .otherwise(() => false)
  }, [scanStatus, currentScanId])
  return (
    <div className={csn(style.main, "flex a-center j-center")}>
      <ScanStatusIndicator />
      <ExposureStatusWatcher />
      <BedArm />
      <ControlBtns />
      <div className={csn(style.studyBtns, "flex a-center j-center column")}>
        <Popconfirm
          title="是否重设该检查？"
          okText="确认"
          cancelText="取消"
          disabled={isScanning}
          onConfirm={async () => {
            try {
              if (scanStatus[currentScanId] !== "locating") {
                await scanFlowApiClient
                  .scanFlowStop(undefined, {
                    params: { scanId: currentScanId },
                  })
                  .catch((err: any) => console.log(err.message))
              }
              await studyApiClient
                .deleteStudy(undefined, { params: { id: studyId } })
                .then(() => {
                  message.success("删除成功")
                  setLocation("/inspect/create-patient/" + patientId)
                })
                .catch((err: any) => console.log(err.message))
              refresh()
            } catch (err: any) {
              message.error("删除失败，" + err.message)
            }
          }}
        >
          <Button
            className={style.btn}
            type="text"
            disabled={isScanning}
            size="large"
          >
            重设检查
          </Button>
        </Popconfirm>
        <Button
          className={style.btn}
          type="text"
          disabled={isScanning}
          size="large"
          onClick={async () => {
            if (scanStatus[currentScanId] !== "locating") {
              await scanFlowApiClient
                .scanFlowStop(undefined, { params: { scanId: currentScanId } })
                .catch((err: any) => console.log(err.message))
            }
            match(agreeAnalysis)
              .with(true, () => {
                setLocation(
                  "/analysis/patient/" +
                    patientId +
                    "/study/" +
                    studyId +
                    "/protocol/" +
                    protocolId,
                )
              })
              .otherwise(() => {
                setLocation("/patient-list")
              })
          }}
        >
          结束检查
        </Button>
        <div className={style.agree}>
          <Checkbox
            disabled={isScanning}
            checked={agreeAnalysis}
            onChange={(e) => setAgreeAnalysis(e.target.checked)}
          >
            检查结束后开始分析
          </Checkbox>
        </div>
      </div>
    </div>
  )
}
