import { cameraApiClient } from "@api/camera-api"
import { forearmQaApiClient } from "@api/forearm-qa-api"
import {
  AcquisitionStatusAtom,
  IsLoadingMonitorAtom,
  QaStatusAtom,
} from "@atoms/control/forearm-qa-atom"
import style from "@styles/features/control/acquisition.module.scss"
import { Button, Modal, message } from "antd"
import { ButtonType } from "antd/es/button"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { FC, useEffect, useState } from "react"
import { P, match } from "ts-pattern"
import { v4 as uuidv4 } from "uuid"
import { Image } from "./image"
import { Monitor } from "./monitor"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { z } from "zod"
import { HisPatientInfoSchema } from "@schema/patient/patient-item-schema"
import { scanApiClient } from "@api/scan-api"
import { scanFlowApiClient } from "@api/scan-flow"
import { MeasurementResultSchema } from "@schema/control/qa-schema"
import FinishedIcon from "@assets/icons/control/finished.svg"
import WarningIcon from "@assets/icons/control/warning.svg"
import { useLocation } from "wouter"

// 图像采集
export const Acquisition: FC<{}> = ({}) => {
  const controlStatus = useAtomValue(QaStatusAtom)
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const [qaId, setQaId] = useState(uuidv4())
  const [densityGPerCm, setDensityGPerCm] = useState(0)
  const [deviationPerCent, setDeviationPerCent] = useState(0)
  const qaMsg$ = useServerEventsR("forearm.qa", MeasurementResultSchema)

  useEffect(() => {
    return () => {
      setAcquisitionStatus("default")
    }
  }, [])

  useEffect(() => {
    const s = qaMsg$.subscribe({
      next(v) {
        match(v)
          .with({ Kind: "Ok" }, (vv) => {
            let result = JSON.parse(vv.Result)
            setDensityGPerCm(Math.floor(result.DensityGPerCm * 100) / 100 || 0)
            setDeviationPerCent(
              Math.floor(result.DeviationPerCent * 100) / 100 || 0,
            )
          })
          .with({ Kind: "Error" }, (vv) => {
            message.error("测量错误，" + vv.Message)
          })
          .otherwise(() => {})
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [qaMsg$])

  return (
    <div className={csn(style.main)}>
      <div
        className={csn(
          style.tips,
          controlStatus === "measure" ? style.visibility : "",
        )}
      >
        注意：图像采集前请移除前臂体外异物（首饰等）
      </div>
      <div className="flex">
        <div className={style.imageBox}>
          <div className={style.image}>
            {acquisitionStatus === "monitor" ? <Monitor /> : <Image />}
          </div>
          <div className={csn(style.descList, "flex a-center")}>
            <div className={style.desc}>当前点：X-273, Y-548</div>
            <div className={style.desc}>灰度值：00000000</div>
          </div>
        </div>
        <div className={style.info}>
          <div className={style.table}>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>体模名称</div>
              <div className={style.desc}>水模</div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>体模规格</div>
              <div className={style.desc}>40*60*80 mm</div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>体模材料</div>
              <div className={style.desc}>有机玻璃</div>
            </div>
          </div>
          <div
            className={csn(
              style.measurement,
              controlStatus === "measure" ? "" : "hidden",
            )}
          >
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>体模密度： </div>
              <div className={style.desc}>{densityGPerCm}g/cm²</div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>计算误差：</div>
              <div className={style.desc}>{deviationPerCent}%</div>
            </div>
          </div>
          <div className={style.btns}>
            {controlStatus === "acquisition" ? (
              <AcquisitionBtns qaId={qaId} setQaId={setQaId} />
            ) : (
              <MeasurementBtns
                setQaId={setQaId}
                deviationPerCent={deviationPerCent}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
const AcquisitionBtns = ({
  qaId,
  setQaId,
}: {
  qaId: string
  setQaId: (id: string) => void
}) => {
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const [loading, setLoading] = useAtom(IsLoadingMonitorAtom)

  useEffect(() => {
    if (acquisitionStatus === "recapture") {
      setQaId(uuidv4())
    }
  }, [acquisitionStatus])

  // 监控摆位
  const onMonitor = () => {
    setAcquisitionStatus("monitor")
    setLoading(true)
  }

  // 开始扫描
  const onStart = () => {
    const start = async () => {
      return await forearmQaApiClient.startQA(undefined, { params: { qaId } })
    }
    start()
      .then(() => {
        setAcquisitionStatus("gather")
      })
      .catch((err) => console.log(err))
  }
  // 停止采集
  const onStop = () => {
    const stop = async () => {
      return await scanFlowApiClient.scanFlowStop(undefined, {
        params: { scanId: qaId },
      })
    }
    stop()
      .then(() => {
        setQaId(uuidv4())
        setAcquisitionStatus("recapture")
      })
      .catch(console.log)
  }
  // 重新采集
  const reStart = () => {
    setQaId(uuidv4())
    setAcquisitionStatus("recapture")
  }
  // 采集完成
  const onFinished = () => {
    const measure = async () => {
      return await forearmQaApiClient.getResultQA(undefined, {
        params: { qaId },
      })
    }
    measure()
      .then(() => {
        setAcquisitionStatus("finished")
        setControlStatus("measure")
      })
      .catch((err) => console.log(err))
  }

  return (
    <>
      <Button
        className={csn(style.btn)}
        type={
          match(acquisitionStatus)
            .with(P.union("default", "recapture"), () => "primary")
            .otherwise(() => "default") as ButtonType
        }
        disabled={match(acquisitionStatus)
          .with(P.union("default", "recapture"), () => false)
          .otherwise(() => true)}
        onClick={() => onMonitor()}
      >
        监控摆位
      </Button>
      <Button
        className={csn(
          style.btn,
          acquisitionStatus === "stopping" ? "hidden" : "",
        )}
        type={
          match(acquisitionStatus)
            .with(P.union("monitor", "recapture"), () => "primary")
            .otherwise(() => "default") as ButtonType
        }
        disabled={match(acquisitionStatus)
          .with(P.union("monitor", "recapture"), () => false)
          .otherwise(() => true)}
        onClick={() => onStart()}
      >
        {acquisitionStatus === "recapture" ? "重新采集" : "开始采集"}
      </Button>
      <Button
        className={csn(
          style.btn,
          acquisitionStatus === "stopping" ? "" : "hidden",
        )}
        type={"primary"}
        onClick={reStart}
      >
        重新采集
      </Button>
      <Button
        className={csn(style.btn)}
        type={acquisitionStatus === "gather" ? "primary" : "default"}
        disabled={acquisitionStatus !== "gather"}
        onClick={onStop}
      >
        停止采集
      </Button>
      <Button
        className={csn(style.btn)}
        type={acquisitionStatus === "finished" ? "primary" : "default"}
        disabled={acquisitionStatus !== "finished"}
        onClick={onFinished}
      >
        采集完成
      </Button>
    </>
  )
}
const MeasurementBtns = ({
  deviationPerCent,
  setQaId,
}: {
  deviationPerCent: number
  setQaId: (id: string) => void
}) => {
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const [open, setOpen] = useState(false)
  const [location, setLocation] = useLocation()
  const [status, setStatus] = useState<"default" | "check" | "notCheck">(
    "default",
  )

  useEffect(() => {
    if (controlStatus === "measure") {
      setOpen(true)
    }
  }, [controlStatus, deviationPerCent])

  useEffect(() => {
    match(status)
      .with("check", () => {
        // 头都自动矫正后关闭
        setTimeout(() => {
          setOpen(false)
        }, 2000)
      })
      .with("notCheck", () => {
        setTimeout(() => {
          setOpen(false)
        }, 2000)
      })
      .otherwise(() => {})
  }, [status])

  return (
    <>
      <Button
        className={csn(style.btn)}
        type="primary"
        onClick={() => {
          setQaId(uuidv4())
          setAcquisitionStatus("default")
          setControlStatus("acquisition")
        }}
      >
        重新质控
      </Button>
      <Button
        className={csn(style.btn)}
        type="primary"
        onClick={() => {
          setLocation("/")
        }}
      >
        质控完成
      </Button>
      <Modal
        open={open}
        footer={null}
        centered
        width={496}
        closeIcon={null}
        className={style.modalBox}
      >
        <div
          className={csn(
            style.modal,
            "flex column a-center",
            status === "default" ? "" : "hidden",
          )}
        >
          <div className={style.desc}>是否矫正</div>
          <div className="flex a-center j-center">
            <Button
              style={{ marginRight: "1.6rem" }}
              className={style.btn}
              size="large"
              type="default"
              onClick={() => {
                setStatus("notCheck")
              }}
            >
              否
            </Button>
            <Button
              className={style.btn}
              size="large"
              type="primary"
              onClick={() => {
                setStatus("check")
              }}
            >
              是
            </Button>
          </div>
        </div>
        <div
          className={csn(
            style.modal,
            "flex column a-center",
            status === "check" ? "" : "hidden",
          )}
        >
          <div className={style.icon}>
            <FinishedIcon />
          </div>
          <div className={style.desc}>
            校正已完成，建议重新质控，已确认设备符合标准
          </div>
        </div>
        <div
          className={csn(
            style.modal,
            "flex column a-center",
            status === "notCheck" ? "" : "hidden",
          )}
        >
          <div className={style.icon}>
            <WarningIcon />
          </div>
          <div className={style.desc}>系统可能存在误差，请谨慎使用</div>
        </div>
      </Modal>
    </>
  )
}
