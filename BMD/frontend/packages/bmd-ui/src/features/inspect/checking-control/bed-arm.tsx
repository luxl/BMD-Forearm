import style from "@styles/features/inspect/check-control.module.scss";
import { Button } from "antd";
import csn from "classnames";
import { FC, useMemo } from "react";
import {CurrentScanStatusAtom} from "@atoms/study/protocol-scan-atom";
import { match } from "ts-pattern";
import {useAtomValue} from "jotai/react";


export const BedArm: FC<{}> = () => {
  const scanStatus = useAtomValue(CurrentScanStatusAtom)

  const isActive = useMemo(() => {
    return match(scanStatus)
      .with("locating", "succeed", "failed", () => false)
      .otherwise(() => true)
  }, [scanStatus])

  return <div className={style.bedArm}>
    <div className={style.title}>床臂控制</div>
    <div className={csn(style.btns, "flex a-center j-center")}>
      <Button className={style.btn} disabled={isActive} type="text" size="large">复位</Button>
      <Button className={style.btn} disabled={isActive} type="text" size="large">准备</Button>
    </div>
  </div>
}