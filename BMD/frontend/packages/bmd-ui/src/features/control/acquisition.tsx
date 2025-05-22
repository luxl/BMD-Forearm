import { CloseCircleOutlined, LoadingOutlined } from "@ant-design/icons"
import { forearmQaApiClient } from "@api/forearm-qa-api"
import { scanFlowApiClient } from "@api/scan-flow"
import { systemApiClient } from "@api/system-api"
import FinishedIcon from "@assets/icons/control/finished.svg"
import FailedIcon from "@assets/icons/control/failed.svg"
import GatherFinishedIcon from "@assets/icons/control/gather-finished.svg"
import MeasureIcon from "@assets/icons/control/measure.svg"
import MonitorIcon from "@assets/icons/control/monitor.svg"
import ReQaIcon from "@assets/icons/control/re-qa.svg"
import StartIcon from "@assets/icons/control/start.svg"
import StopIcon from "@assets/icons/control/stop.svg"
import WarningIcon from "@assets/icons/control/warning.svg"
import {
  AcquisitionStatusAtom,
  IsConnectedMonitorAtom,
  QaLastResultAtom,
  QaStatusAtom,
} from "@atoms/control/forearm-qa-atom"
import { IsMachineConnectAtom } from "@atoms/user-atom"
import { MeasurementResultSchema } from "@schema/control/qa-schema"
import { ServerScanStateSchema } from "@schema/protocol/scan-schema"
import style from "@styles/features/control/acquisition.module.scss"
import { Button, Modal, message } from "antd"
import csn from "classnames"
import { deepEqual } from "fast-equals"
import { useAtom, useAtomValue } from "jotai"
import { FC, useEffect, useState } from "react"
import { distinctUntilChanged } from "rxjs"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { P, match } from "ts-pattern"
import { useDebounceCallback } from "usehooks-ts"
import { v4 as uuidv4 } from "uuid"
import { useLocation } from "wouter"
import { z } from "zod"
import { Monitor } from "./monitor"
import { MoveInfo } from "./move-info"
import { Image } from "./qa-image"
import { Numerical } from "@atoms/analysis/analysis-atom"
import * as mathjs from "mathjs"

const ReconStateSchema = z.object({
  Kind: z.enum(["ERROR", "OK"]),
})

// 图像采集
export const Acquisition: FC<{}> = ({}) => {
  const density = 0.56 //日检密度
  const controlStatus = useAtomValue(QaStatusAtom)
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const [qaId, setQaId] = useState(uuidv4())
  const [densityGPerCm, setDensityGPerCm] = useState(0)
  const [deviationPerCent, setDeviationPerCent] = useState(0)
  const [qaLastResult, setQaLastResult] = useAtom(QaLastResultAtom)
  const qaMsg$ = useServerEventsR("forearm.qa", MeasurementResultSchema)
  // const qaCurrentPotion = useAtomValue(QaCurrentPointAtom)
  const serverStateEvent$ = useServerEventsR(
    "server-scan-state",
    ServerScanStateSchema,
  )
  const reconState$ = useServerEventsR("recon.state", ReconStateSchema)
  const [imageId, setImageId] = useState("")
  const [reconState, setReconState] = useState<
    "default" | "success" | "failed"
  >("default")
  const [gatherState, setGatherState] = useState<
    "default" | "success" | "failed"
  >("default")
  const [measureState, setMeasureState] = useState<
    "default" | "success" | "failed"
  >("default")

  useEffect(() => {
    if (acquisitionStatus === "recapture") {
      setQaId(uuidv4())
    }
  }, [acquisitionStatus])

  // 采集是否成功
  useEffect(() => {
    const s = serverStateEvent$
      .pipe(distinctUntilChanged((prev, curr) => deepEqual(prev, curr)))
      .subscribe({
        next(v) {
          match(v.State)
            .with("succeed", () => {
              setImageId(v.ScanId)
              setGatherState("success")
              // console.log("22222222222", DateTime.now())
            })
            .with("failed", () => {
              message.error("采集失败，请重新采集", 4)
              setGatherState("failed")
            })
            .otherwise(() => {})
        },
      })
    return () => s.unsubscribe()
  }, [serverStateEvent$])

  // 重建
  useEffect(() => {
    const s = reconState$.subscribe({
      next(v) {
        match(v)
          .with({ Kind: "ERROR" }, () => {
            console.error("重建失败 in QA")
            // message.error("重建失败")
            setReconState("failed")
          })
          .with({ Kind: "OK" }, () => {
            setReconState("success")
          })
          .otherwise(() => {
            setReconState("default")
          })
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [reconState$, setReconState])

  useEffect(() => {
    // console.log(acquisitionStatus, gatherState, reconState, measureState)
    match([acquisitionStatus, gatherState, reconState, measureState])
      .with(["gather", "success", "success", "success"], () => {
        setAcquisitionStatus("finished")
      })
      .with(
        ["gather", "failed", P._, P._],
        // ["gather", P._, "failed", P._], // don't care whether recon failed
        ["gather", P._, P._, "failed"],
        ["finished", "failed", P._, P._],
        // ["finished", P._, "failed", P._],
        ["finished", P._, P._, "failed"],
        () => {
          setAcquisitionStatus("default")
          setQaId(uuidv4())
          setReconState("default")
          setGatherState("default")
          setMeasureState("default")
        },
      )
      .otherwise(() => {})
  }, [acquisitionStatus, reconState, gatherState, measureState])

  useEffect(() => {
    const getResult = async () => {
      return await forearmQaApiClient.getLastResultQA()
    }
    getResult()
      .then((s) => {
        setQaLastResult(s)
      })
      .catch((err) => {
        console.log(err)
      })
    return () => {
      setAcquisitionStatus("default")
      setQaLastResult(null)
    }
  }, [])

  useEffect(() => {
    if (!qaLastResult) return
    let result = JSON.parse(qaLastResult.result.result_)
    setDensityGPerCm(result.DensityGPerCm)
    setDeviationPerCent(result.DeviationPerCent)
  }, [qaLastResult])

  useEffect(() => {
    const s = qaMsg$.subscribe({
      next(v) {
        match(v)
          .with({ Kind: "Ok" }, (vv) => {
            setMeasureState("success")
            let result = JSON.parse(vv.Result)
            setDensityGPerCm(result.DensityGPerCm)
            setDeviationPerCent(result.DeviationPerCent)
          })
          .with({ Kind: "Error" }, (vv) => {
            setMeasureState("failed")
            message.error("测量失败，请重试")
            console.log(vv)
          })
          .otherwise(() => {})
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [qaMsg$])

  const onFresh = () => {
    setReconState("default")
    setGatherState("default")
    setMeasureState("default")
  }

  // 计算误差
  const countDeviationPerCent = match(densityGPerCm)
    .with(P.number, (p) => {
      return match(p)
        .with(P.number.lte(0), () => 100)
        .otherwise((p) =>
          (
            Math.abs(
              mathjs.divide(
                mathjs.subtract(
                  Math.abs(Number(Numerical(p, 3, "0"))),
                  density,
                ),
                density,
              ),
            ) * 100
          ).toFixed(1),
        )
    })
    .otherwise(() => 100)

  return (
    <div className={csn(style.main)}>
      <div className="flex">
        <div className={style.imageBox}>
          <div className={style.image}>
            {acquisitionStatus === "monitor" ? <Monitor /> : <></>}
            <div
              style={{
                width: "100%",
                height: "100%",
                display: acquisitionStatus === "monitor" ? "none" : "block",
              }}
            >
              <Image
                gatherState={gatherState}
                reconState={reconState}
                measureState={measureState}
              />
            </div>
          </div>
          <div
            className={csn(
              style.descList,
              "flex a-center",
              controlStatus === "acquisition" ? "hidden" : "",
            )}
          >
            <MoveInfo />
          </div>
        </div>
        {controlStatus === "acquisition" ? (
          <div className={style.gather}>
            <div className={style.theme}>校准采集</div>
            <AcquisitionBtns
              onFresh={onFresh}
              qaId={qaId}
              setQaId={setQaId}
              reconState={reconState}
            />
            <div className={style.msgs}>
              <div className={style.msg}>体模信息：INNO铝体模</div>
              <div className={style.msg}>
                注意：图像采集前请移除前臂体外异物（首饰等）
              </div>
            </div>
          </div>
        ) : (
          <div className={style.measure}>
            <div className={style.theme}>校准测量</div>
            <MeasurementBtns
              setQaId={setQaId}
              deviationPerCent={Number(countDeviationPerCent)}
            />
            <div className={csn(style.results, "flex a-center")}>
              <div className={style.result}>
                体模密度：{Numerical(density)}g/cm²
              </div>
              <div className={style.result}>
                测试密度：
                {densityGPerCm ? Numerical(densityGPerCm, 3, "0") : "0"}
                g/cm²
              </div>
              <div className={style.result}>
                计算误差：
                {countDeviationPerCent ? countDeviationPerCent : "0"}%
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
const AcquisitionBtns = ({
  qaId,
  setQaId,
  reconState,
  onFresh,
}: {
  qaId: string
  setQaId: (id: string) => void
  reconState: "default" | "failed" | "success"
  onFresh: () => void
}) => {
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const [isConnectedMonitor, setConnectedMonitor] = useAtom(
    IsConnectedMonitorAtom,
  )
  const [isMachineConnect] = useAtom(IsMachineConnectAtom)

  // 监控摆位
  const onMonitor = () => {
    if (!isMachineConnect) {
      Modal.error({
        centered: true,
        title: "设备未连接",
        content: "设备未连接，请检查设备",
        footer: (
          <div className="flex a-center j-end">
            <Button
              type="primary"
              size="large"
              style={{ background: "#44A755" }}
              onClick={() => {
                Modal.destroyAll()
              }}
            >
              关闭
            </Button>
          </div>
        ),
      })
    } else {
      setAcquisitionStatus("monitor")
      setConnectedMonitor(true)
      openLed()
    }
  }

  const openLed = () => {
    systemApiClient.turnOnLed(undefined).catch((err) => {
      message.error({ content: "打开LED失败", key: "camera" })
      console.log(err)
    })
  }

  useEffect(() => {
    return () => {
      systemApiClient.turnOffLed(undefined).catch((err) => {
        message.error({ content: "关闭LED失败", key: "camera" })
        console.log(err)
      })
    }
  }, [])

  // 开始扫描
  const onStart = () => {
    const start = async () => {
      return await forearmQaApiClient.startQA(undefined, { params: { qaId } })
    }
    start()
      .then(() => {
        setAcquisitionStatus("gather")
        // console.log("1111111", DateTime.now())
        setConnectedMonitor(false)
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
        onFresh()
      })
      .catch((err) => console.log(err))
  }
  const onMonitorDebounced = useDebounceCallback(onMonitor, 300)
  const onStartDebounced = useDebounceCallback(onStart, 300)
  const onStopDebounced = useDebounceCallback(onStop, 300)
  const onFinishedDebounced = useDebounceCallback(onFinished, 300)
  return (
    <div className={style.btns}>
      <Button
        className={csn(style.btn)}
        type={"primary"}
        disabled={match(acquisitionStatus)
          .with(P.union("default", "recapture"), () => false)
          .otherwise(() => true)}
        onClick={() => {
          onMonitorDebounced()
        }}
      >
        <MonitorIcon />
        测试
      </Button>
      <Button
        className={csn(
          style.btn,
          acquisitionStatus === "stopping" ? "hidden" : "",
        )}
        type={"primary"}
        disabled={match([acquisitionStatus, isMachineConnect])
          .with(P.union(["monitor", true]), () => false)
          .otherwise(() => true)}
        onClick={() => onStartDebounced()}
      >
        <StartIcon />
        采集
      </Button>
      <Button
        className={csn(style.btn)}
        type={"primary"}
        disabled={match(acquisitionStatus)
          .with(P.union("gather"), () => false)
          .otherwise(() => true)}
        onClick={onStopDebounced}
      >
        <StopIcon />
        停止
      </Button>
      <Button
        className={csn(style.btn)}
        type={"primary"}
        disabled={match([acquisitionStatus, reconState])
          .with([P.union("finished"), "success"], () => false)
          .otherwise(() => true)}
        onClick={onFinishedDebounced}
      >
        <GatherFinishedIcon />
        完成
      </Button>
    </div>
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
  const [status, setStatus] = useState<
    "default" | "check" | "notCheck" | "loading" | "success" | "failed"
  >("default")

  useEffect(() => {
    const perCent = Math.abs(deviationPerCent)
    if (controlStatus === "measure" && acquisitionStatus === "finished") {
      match(perCent)
        .with(P.number.between(5, 25), () => {
          setStatus("default")
          setOpen(true)
        })
        .with(P.number.lt(1), () => {
          setStatus("success")
          setOpen(true)
        })
        .with(P.number.gt(25), () => {
          setStatus("failed")
          setOpen(true)
        })
        .otherwise(() => {})
    }
  }, [controlStatus, acquisitionStatus, deviationPerCent])

  useEffect(() => {
    match(status)
      .with("check", "notCheck", "success", "failed", () => {
        setTimeout(() => {
          setOpen(false)
        }, 3000)
      })
      .otherwise(() => {})
  }, [status, open])

  const onFinished = () => {
    setLocation("/", { replace: true })
  }

  return (
    <div className={csn(style.btns, style.measureBtn)}>
      <Button
        className={csn(style.btn, open ? style.default : "")}
        type={open ? "default" : "primary"}
        onClick={() => {
          setQaId(uuidv4())
          setAcquisitionStatus("default")
          setControlStatus("acquisition")
        }}
      >
        <ReQaIcon />
        重新校准
      </Button>
      <Button
        className={csn(style.btn, style.default)}
        type="default"
        onClick={() => onFinished()}
      >
        <MeasureIcon />
        校准完成
      </Button>
      <Modal
        open={open}
        footer={null}
        centered
        width={496}
        closeIcon={null}
        className={style.modalBox}
        maskClosable
        onCancel={() => {
          match(status)
            .with(
              "failed",
              "check",
              "failed",
              "success",
              "notCheck",
              "loading",
              () => {
                setOpen(false)
              },
            )
            .otherwise(() => {})
        }}
      >
        {/* 是否矫正 */}
        <div
          className={csn(
            style.modal,
            "flex column a-center",
            status === "default" ? "" : "hidden",
          )}
        >
          <div className={style.desc}>是否校正</div>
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
                setStatus("loading")
                setTimeout(() => {
                  setStatus("check")
                }, 2000)
              }}
            >
              是
            </Button>
          </div>
        </div>
        {/* 矫正完成 */}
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
            校正已完成，建议重新校准，已确认设备符合标准
          </div>
        </div>
        {/* 不矫正提示误差 */}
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
          <div className={style.concat}>请联系英纳瑞售后服务</div>
        </div>
        {/* 矫正中 */}
        <div
          className={csn(
            style.modal,
            "flex column a-center",
            status === "loading" ? "" : "hidden",
          )}
        >
          <div className={style.icon}>
            <LoadingOutlined style={{ fontSize: "4rem", color: "#44A755" }} />
          </div>
          <div className={style.desc}>正在校正中，请稍等...</div>
        </div>
        {/* 日检成功 */}
        <div
          className={csn(
            style.modal,
            "flex column a-center",
            status === "success" ? "" : "hidden",
          )}
        >
          <div className={style.icon}>
            <FinishedIcon />
          </div>
          <div className={style.desc}>校准成功</div>
        </div>
        {/* 日检失败 */}
        <div
          className={csn(
            style.modal,
            "flex column a-center",
            status === "failed" ? "" : "hidden",
          )}
        >
          <div className={style.icon}>
            <FailedIcon />
          </div>
          <div className={style.desc}>校准失败，请联系售后工程师或重新校准</div>
        </div>
      </Modal>
    </div>
  )
}
