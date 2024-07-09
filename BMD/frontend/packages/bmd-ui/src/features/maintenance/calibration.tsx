import { FC, useState } from "react"
import style from "@styles/features/maintenance/calibration.module.scss"
import csn from "classnames"
import { Button, message, Modal, Spin } from "antd"
import {
  SyncOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PoweroffOutlined,
} from "@ant-design/icons"

export const Calibration: FC<{}> = () => {
  const [loading, setLoading] = useState(false)
  const [calibrated, setCalibrated] = useState(false)
  const [title, setTitle] = useState("正在校准中...")

  const onStart = () => {
    setLoading(true)
    setTitle("正在校准中...")
    // todo api
    setTimeout(() => {
      setCalibrated(true)
      onSuccess("校正成功！")
      // onError("校正失败！")
    }, 1000)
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
          <div className={style.title}>是否不进行亮暗场校正？</div>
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
    // todo api
    setTimeout(() => {
      setCalibrated(true)
      // onSuccess("重置校正成功！")
      onError("重置校正失败！")
    }, 1000)
  }

  return (
    <div className={style.main}>
      <div className={csn(style.mask, loading ? "" : "hidden")}>
        <SyncOutlined
          spin
          className={csn(style.icon, calibrated ? "hidden" : "")}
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
