import { FC, useEffect, useState } from "react"
import style from "@styles/features/maintenance/calibration.module.scss"
import csn from "classnames"
import { Button, message, Modal, Progress, Spin } from "antd"
import {
  SyncOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { z } from "zod"
import { distinctUntilChanged } from "rxjs"
import { deepEqual } from "fast-equals"
import { calibrationApiClient } from "@api/calibration-api"
import { v4 as uuidv4 } from "uuid"
import { FlatFieldScanStateSchema } from "@schema/maintenance/calibration-schema"
import { match } from "ts-pattern"

export const Calibration: FC<{}> = () => {
  const [loading, setLoading] = useState(false)
  const [calibrated, setCalibrated] = useState(false)
  const [title, setTitle] = useState("正在校准中...")
  const calibration$ = useServerEventsR(
    "FlatFieldScanState",
    FlatFieldScanStateSchema,
    // z.any()
  )
  const [scanId, setScanId] = useState(uuidv4())
  const [progress, setProgress] = useState(0)

  const onStart = () => {
    setLoading(true)
    setTitle("正在校准中...")
    calibrationApiClient
      .startCalibration(undefined, { params: { scanId } })
      .catch((e) => {
        setCalibrated(true)
        onError("校正失败！")
      })
  }
  const onSuccess = (title: string) => {
    Modal.info({
      title: "",
      width: 496,
      centered: true,
      footer: null,
      icon: null,
      mask: false,
      maskClosable: true,
      onCancel: (close) => {
        setLoading(false)
        setCalibrated(false)
        close()
      },
      content: (
        <div className={style.success}>
          <CheckCircleOutlined className={style.icon} />
          <div className={style.title}>{title}</div>
        </div>
      ),
    })
  }
  const onError = (title: string) => {
    Modal.info({
      title: "",
      width: 496,
      centered: true,
      footer: null,
      icon: null,
      mask: false,
      maskClosable: true,
      onCancel: (close) => {
        setLoading(false)
        setCalibrated(false)
        close()
      },
      content: (
        <div className={csn(style.success, style.error)}>
          <CloseCircleOutlined className={style.icon} />
          <div className={style.title}>{title}</div>
        </div>
      ),
    })
  }
  useEffect(() => {
    const s = calibration$
      .pipe(distinctUntilChanged((prev, curr) => deepEqual(prev, curr)))
      .subscribe({
        next(v) {
          match(v)
            .with(
              { Kind: "FlatFieldIdleState" },
              { Kind: "DarkFieldScanState" },
              { Kind: "DarkFieldScanDoneState" },
              { Kind: "LightFieldScanState" },
              (vv) => {
                setProgress(vv.Progress)
              },
            )
            .with({ Kind: "FlatFieldFinishedState" }, (vv) => {
              setCalibrated(true)
              onSuccess("校正成功！")
              setProgress(vv.Progress)
            })
            .with({ Kind: "FlatFieldScanErrorState" }, (vv) => {
              setCalibrated(true)
              onError(vv.ErrorMessage)
            })
            .otherwise(() => {})
        },
      })
    return () => s.unsubscribe()
  }, [calibration$, setCalibrated, onSuccess, onError, setProgress])

  const onCancel = () => {
    setCalibrated(true)
    setLoading(true)
    Modal.info({
      title: "",
      width: 496,
      centered: true,
      footer: null,
      mask: false,
      icon: null,
      content: (
        <div className={csn(style.cancel)}>
          <div className={style.title}>是否重置校正？</div>
          <div className={csn(style.btns, "flex a-center j-center")}>
            <Button
              type="default"
              className={style.btn}
              onClick={() => {
                Modal.destroyAll()
                setLoading(false)
                setCalibrated(false)
              }}
            >
              否
            </Button>
            <Button
              type="primary"
              className={style.btn}
              onClick={onNotCalibrated}
            >
              是
            </Button>
          </div>
        </div>
      ),
    })
  }
  const onNotCalibrated = () => {
    setCalibrated(false)
    Modal.destroyAll()
    setTitle("正在重置校准中...")
    calibrationApiClient
      .resetCalibration(undefined)
      .then(() => {
        setCalibrated(true)
        onSuccess("重置校正成功！")
      })
      .catch((e) => {
        setCalibrated(true)
        onError("重置校正失败！")
        console.log(e)
      })
  }

  return (
    <div className={style.main}>
      <div className={csn(style.mask, loading ? "" : "hidden")}>
        {/* <SyncOutlined
          spin
          className={csn(style.icon, calibrated ? "hidden" : "")}
        /> */}
        <Progress
          className={csn(style.progress, calibrated ? "hidden" : "")}
          type="circle"
          percent={progress}
          status="active"
          size={80}
        />
        <div className={csn(style.tip, calibrated ? "hidden" : "")}>
          {title}
        </div>
      </div>
      <div className={style.group}>
        <div className={style.theme}>亮暗场校正</div>
        <div className={csn(style.btns, "flex a-center")}>
          <Button type="primary" className={style.btn} onClick={onStart}>
            开始校正
          </Button>
          <Button type="primary" className={style.btn} onClick={onCancel}>
            重置校正
          </Button>
        </div>
      </div>
    </div>
  )
}
