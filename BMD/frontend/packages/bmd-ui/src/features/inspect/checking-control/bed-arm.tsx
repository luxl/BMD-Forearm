import BulbIcon from "@assets/icons/inspect/blub.svg";
import SpeedLimiterIcon from "@assets/icons/inspect/speed-limiter.svg";
import style from "@styles/features/inspect/check-control.module.scss";
import { Button } from "antd";
import csn from "classnames";
import { FC, useMemo } from "react";
import { useAtom } from "jotai"
import { CurrentScanIdAtom, ScanStatusAtom } from "@atoms/study/protocol-scan-atom";
import { match } from "ts-pattern";


export const BedArm: FC<{}> = () => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(ScanStatusAtom)

  const isActive = useMemo(() => {
    return match([scanStatus[currentScanId]]).with(
      ["scanning"],
      ["scan-paused"],
      () => {
        return true
      }
    ).otherwise(() => false)
  }, [scanStatus, currentScanId
  ])

  return <div className={style.bedArm}>
    <div className={style.title}>床臂控制</div>
    <div className={csn(style.btns, "flex a-center j-center")}>
      <Button className={style.btn} disabled={isActive} type="text" size="large">复位</Button>
      <Button className={style.btn} disabled={isActive} type="text" size="large">准备</Button>
    </div>
  </div>
}