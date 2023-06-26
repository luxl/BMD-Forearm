import BulbIcon from "@assets/icons/inspect/blub.svg";
import SpeedLimiterIcon from "@assets/icons/inspect/speed-limiter.svg";
import style from "@styles/features/inspect/check-control.module.scss";
import csn from "classnames";
import { FC } from "react";


export const Bulb: FC<{}> = () => {
  return <div className={style.bulb}>
    <div className={csn(style.item, style.active, "flex a-center")}>
      <div className={style.icon}>  <BulbIcon /> </div>
      <div className={style.title}>球管工作中</div>
    </div>
    <div className={csn(style.item, "flex a-center")}>
      <div className={style.icon}>  <SpeedLimiterIcon /> </div>
      <div className={style.title}>限束器已开启</div>
    </div>
  </div>
}