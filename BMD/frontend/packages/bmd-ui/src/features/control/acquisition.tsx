import { FC } from "react"
import csn from "classnames"
import style from "@styles/features/control/acquisition.module.scss"
import { Button } from "antd"
import { Monitor } from "./monitor"
import { ImageView } from "./image"
import {
  AcquisitionStatusAtom,
  ControlStatus,
  ControlStatusAtom,
} from "@atoms/control/control-atom"
import { cameraApiClient } from "@api/camera-api"
import { useAtom, useAtomValue } from "jotai"

// 图像采集
export const Acquisition: FC<{}> = ({}) => {
  const controlStatus = useAtomValue(ControlStatusAtom)
  const acquisitionStatus = useAtomValue(AcquisitionStatusAtom)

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
            {acquisitionStatus === "monitor" ? <Monitor /> : <ImageView />}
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
          <div className={style.measurement}>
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
        </div>
      </div>
    </div>
  )
}
const AcquisitionBtns = () => {
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)

  return (
    <>
      <Button
        className={csn(style.btn)}
        type={acquisitionStatus === "default" ? "primary" : "default"}
        disabled={acquisitionStatus !== "default"}
        onClick={() => {
          setAcquisitionStatus("monitor")
          const open = async () => {
            return await cameraApiClient.openCamera(undefined)
          }
          open().catch((err) => console.log(err))
        }}
      >
        监控摆位
      </Button>
      <Button
        className={csn(style.btn)}
        type={acquisitionStatus === "monitor" ? "primary" : "default"}
        disabled={acquisitionStatus !== "monitor"}
        onClick={() => {
          setAcquisitionStatus("gather")
          const close = async () => {
            return await cameraApiClient.closeCamera(undefined)
          }
          close().catch((err) => console.log(err))
        }}
      >
        开始采集
      </Button>
      <Button
        className={csn(style.btn)}
        type={acquisitionStatus === "gather" ? "primary" : "default"}
        disabled={acquisitionStatus !== "gather"}
        onClick={() => {
          setAcquisitionStatus("stopping")
        }}
      >
        停止采集
      </Button>
      <Button
        className={csn(style.btn)}
        type={acquisitionStatus === "stopping" ? "primary" : "default"}
        disabled={acquisitionStatus !== "stopping"}
        onClick={() => {
          setAcquisitionStatus("finished")
          setControlStatus("measure")
        }}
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
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)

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
    </>
  )
}
