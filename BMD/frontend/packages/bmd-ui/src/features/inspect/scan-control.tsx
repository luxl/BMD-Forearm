import { scanFlowApiClient } from "@api/scan-flow"
import { studyApiClient } from "@api/study-api"
import { RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms"
import {
  BedArmMovingStatusAtom,
  CurrentScanIdAtom,
  ScanStatusAtom,
} from "@atoms/study/protocol-scan-atom"
import style from "@styles/features/inspect/check-control.module.scss"
import { Button, Checkbox, Popconfirm, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useMemo, useState } from "react"
import { match, P } from "ts-pattern"
import { useLocation } from "wouter"
import { BedArm } from "./checking-control/bed-arm"
import { ControlBtns } from "./checking-control/control-btns"
import { ExposureStatusWatcher } from "./checking-control/exposure-status-watcher.tsx"
import { ScanStatusIndicator } from "./checking-control/scan-status-indicator.tsx"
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
  const [agreeAnalysis, setAgreeAnalysis] = useState(true)
  const setSelectedPatientIds = useSetAtom(SelectedPatientStudyAtom)
  const tableState = useAtomValue(BedArmMovingStatusAtom)

  const isDisabled = match([scanStatus[currentScanId], tableState])
    .with(["scanning", P.any], () => true)
    .with([P.any, P.union("auto-positioning", "resetting")], () => true)
    .otherwise(() => false)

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
          disabled={isDisabled}
          onConfirm={async () => {
            try {
              if (scanStatus[currentScanId] === "scanning") {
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
              message.error("删除失败")
            }
          }}
        >
          <Button
            className={style.btn}
            type="text"
            disabled={isDisabled}
            size="large"
          >
            重设检查
          </Button>
        </Popconfirm>
        <Button
          className={style.btn}
          type="text"
          disabled={isDisabled}
          size="large"
          onClick={async () => {
            if (scanStatus[currentScanId] === "scanning") {
              await scanFlowApiClient
                .scanFlowStop(undefined, { params: { scanId: currentScanId } })
                .catch((err: any) => console.log(err.message))
            }
            const end = async () => {
              return await studyApiClient
                .putStudyEnd(undefined, { params: { id: studyId } })
                .catch((err: any) => console.log(err.message))
            }
            end()
              .then((data) => {
                match([agreeAnalysis, data?.isDeleted])
                  .with([true, false], () => {
                    setSelectedPatientIds({
                      patient_id: patientId,
                      protocol_id: protocolId,
                      isAnalysed: false,
                      study_id: studyId,
                    })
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
              })
              .catch((err) => console.log(err))
          }}
        >
          结束检查
        </Button>
        <div className={style.agree}>
          <Checkbox
            disabled={isDisabled}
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
