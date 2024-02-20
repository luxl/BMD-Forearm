import { FC, useEffect, useState } from "react"
import csn from "classnames"
import style from "@styles/features/control/acquisition.module.scss"
import { Button, Modal } from "antd"
import { Monitor } from "./monitor"
import {
  AcquisitionStatusAtom,
  QaStatusAtom,
  IsLoadingMonitorAtom,
} from "@atoms/control/forearm-qa-atom"
import { cameraApiClient } from "@api/camera-api"
import { useAtom, useAtomValue } from "jotai"
import { P, match } from "ts-pattern"
import { ButtonType } from "antd/es/button"
import { forearmQaApiClient } from "@api/forearm-qa-api"
import { v4 as uuidv4 } from "uuid"
import { Image } from "./image"

// 图像采集
export const Acquisition: FC<{}> = ({}) => {
  const controlStatus = useAtomValue(QaStatusAtom)
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )

  useEffect(() => {
    return () => {
      setAcquisitionStatus("default")
    }
  }, [])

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
              <div className={style.desc}>0.368g/cm²</div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>计算误差：</div>
              <div className={style.desc}>1%</div>
            </div>
          </div>
          <div className={style.btns}>
            {controlStatus === "acquisition" ? (
              <AcquisitionBtns />
            ) : (
              <MeasurementBtns />
            )}
          </div>
          <div
            className={csn(
              style.message,
              acquisitionStatus === "recapture" ? "" : "hidden",
            )}
          >
            本次采集未完成
          </div>
        </div>
      </div>
    </div>
  )
}
const AcquisitionBtns = () => {
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const [loading, setLoading] = useAtom(IsLoadingMonitorAtom)
  const [qaId, setQaId] = useState(uuidv4())

  // 监控摆位
  const onMonitor = () => {
    setAcquisitionStatus("monitor")
    const open = async () => {
      return await cameraApiClient.openCamera(undefined)
    }
    open()
      .then(() => {
        setLoading(true)
      })
      .catch((err) => console.log(err))
  }

  // 开始扫描
  const onStart = () => {
    const close = async () => {
      return await cameraApiClient.closeCamera(undefined)
    }
    close().catch((err) => console.log(err))
    setAcquisitionStatus("gather")
    // const start = async () => {
    //   return await forearmQaApiClient.startQA(undefined, { params: { qaId } })
    // }
    // start()
    //   .then(() => {
    //     setAcquisitionStatus("gather")
    //   })
    //   .catch((err) => console.log(err))
  }
  // 停止采集
  const onStop = () => {
    setAcquisitionStatus("stopping")
    const start = async () => {
      return await forearmQaApiClient.stopQA(undefined, { params: { qaId } })
    }
    start()
      .then(() => {})
      .catch((err) => console.log(err))
  }
  // 重新采集
  const reStart = () => {
    setAcquisitionStatus("recapture")
  }
  // 采集完成
  const onFinished = () => {
    setAcquisitionStatus("finished")
    setControlStatus("measure")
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
        开始采集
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
const MeasurementBtns = () => {
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (controlStatus === "measure") {
      setOpen(true)
    }
  }, [controlStatus])

  return (
    <>
      <Button
        className={csn(style.btn)}
        type="primary"
        onClick={() => {
          setAcquisitionStatus("default")
          setControlStatus("acquisition")
        }}
      >
        重新质控
      </Button>
      <Button className={csn(style.btn)} type="primary">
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
        <div className={csn(style.modal, "flex column a-center")}>
          <div className={style.desc}>是否矫正</div>
          {/* <div className={ style.desc}>系统误差较大，请重新质控</div> */}
          <Button
            className={style.btn}
            size="large"
            type="primary"
            onClick={() => {
              setOpen(false)
              // >5%     重新质控，弹框 - 是
              // 1% - 3% 自动质控，弹框 - 是
              // <1%     选择(重新质控，完成质控)
            }}
          >
            是
          </Button>
        </div>
      </Modal>
    </>
  )
}
