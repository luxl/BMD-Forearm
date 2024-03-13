import { protocolApiClient } from "@api/protocol-api.ts"
import { scanFlowApiClient } from "@api/scan-flow"
import { studyApiClient } from "@api/study-api"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom.ts"
import { RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms"
import {
  BedArmMovingStatusAtom,
  CurrentScanIdAtom,
  CurrentScanStatusAtom,
  IsResetCheckAtom,
  ProtocolDetailsAtom,
  ProtocolTemplateIdMap,
  ScanStatusAtom,
} from "@atoms/study/protocol-scan-atom"
import { OperatorAtom } from "@atoms/user-atom.ts"
import style from "@styles/features/inspect/check-control.module.scss"
import { Button, Checkbox, Popconfirm, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import { v4 as uuidv4 } from "uuid"
import { match, P } from "ts-pattern"
import { useLocation } from "wouter"
import { ControlBtns } from "./checking-control/control-btns"
import { ScanStatusIndicator } from "./checking-control/scan-status-indicator.tsx"
import { AD, ADR, AR, D, pipe } from "@mobily/ts-belt"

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
  const [selectedPatientIds, setSelectedPatientIds] = useAtom(
    SelectedPatientStudyAtom,
  )
  const operator = useAtomValue(OperatorAtom)
  const setCurrentStatus = useSetAtom(CurrentScanStatusAtom)
  const [protocolDetails, setProtocolDetails] = useAtom(ProtocolDetailsAtom)
  const [isResetCheck, setIsResetCheck] = useAtom(IsResetCheckAtom)

  useEffect(() => {
    setIsResetCheck(false)
  }, [])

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
      {/* <ExposureStatusWatcher /> */}
      {/* <BedArm /> */}
      <ControlBtns />
      <div className={csn(style.studyBtns, "flex a-center j-center column")}>
        <Popconfirm
          title="是否重设该检查？"
          okText="确认"
          cancelText="取消"
          disabled={isScanning}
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
                  // message.success("删除成功")
                  setLocation("/patient-list")
                  setIsResetCheck(true)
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
            disabled={isScanning}
            size="large"
          >
            重设检查
          </Button>
        </Popconfirm>
        <Button
          className={(style.btn, style.primary)}
          type="primary"
          disabled={isScanning}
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
