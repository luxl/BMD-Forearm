import { FC } from "react";
import style from "@styles/features/inspect/check-control.module.scss"
import csn from "classnames"
import { ScanProcess } from "./checking-control/scan-process";
import { Bulb } from "./checking-control/bulb";
import { BedArm } from "./checking-control/bed-arm";
import { ControlBtns } from "./checking-control/control-btns";
import { Button } from "antd";

export const CheckIngControl: FC<{}> = () => {
  return <div className={csn(style.main, "flex a-center j-center")}>
    <ScanProcess />
    <Bulb />
    <BedArm />
    <ControlBtns />
    <div className={csn(style.studyBtns, "flex a-center j-center column")}>
      <Button className={style.btn} type="text" disabled size="large">重设检查</Button>
      <Button className={style.btn} type="text" size="large">结束检查</Button>
    </div>
  </div>
}