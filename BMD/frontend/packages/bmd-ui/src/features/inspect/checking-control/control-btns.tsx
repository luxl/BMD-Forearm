import BulbIcon from "@assets/icons/inspect/blub.svg";
import SpeedLimiterIcon from "@assets/icons/inspect/speed-limiter.svg";
import style from "@styles/features/inspect/check-control.module.scss";
import { Button } from "antd";
import csn from "classnames";
import { FC, useState } from "react";
import ControlPositionIcon from "@assets/icons/inspect/control-position.svg"
import ScanFinishIcon from "@assets/icons/inspect/scan-finish.svg"
import { PlayCircleOutlined, PauseCircleOutlined, DoubleRightOutlined } from "@ant-design/icons"
import { scanStatus } from "@schema/protocol/protocol-scan-schema";


export const ControlBtns: FC<{}> = () => {
  const [status, setStatus] = useState<scanStatus>("locating")

  return <div className={style.controlBtns}>
    {status === "locating" ?
      <Button className={csn(style.btn, style.primary)} type="primary" size="large" icon={<PlayCircleOutlined />}>开始扫描</Button>
      : ""}
    {status === "scanning" ?
      <Button className={csn(style.btn, style.primary)} type="primary" size="large" icon={<PauseCircleOutlined />}>暂停扫描</Button>
      : ""}
    {status === "scan-paused" ?
      <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<PlayCircleOutlined />}>继续扫描</Button>
      : ""}
    {status === "scan-paused" || status === "succeed" || status === "failed"
      ?
      <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ControlPositionIcon />}>重新定位</Button>
      : ""}
    {status === "scan-paused" ?
      <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ScanFinishIcon />}>完成扫描</Button>
      : ""}
    {status === "succeed" || status === "failed" ?
      <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<DoubleRightOutlined />}>下个扫描</Button>
      : ""}
  </div>
}