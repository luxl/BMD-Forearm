import BulbIcon from "@assets/icons/inspect/blub.svg";
import SpeedLimiterIcon from "@assets/icons/inspect/speed-limiter.svg";
import style from "@styles/features/inspect/check-control.module.scss";
import { Button } from "antd";
import csn from "classnames";
import { FC } from "react";


export const BedArm: FC<{}> = () => {
  return <div className={style.bedArm}>
    <div className={style.title}>床臂控制</div>
    <div className={csn(style.btns, "flex a-center j-center")}>
      <Button className={style.btn} disabled type="text" size="large">复位</Button>
      <Button className={style.btn} type="text" size="large">准备</Button>
    </div>
  </div>
}