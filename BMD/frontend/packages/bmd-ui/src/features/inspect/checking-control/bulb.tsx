import BulbIcon from "@assets/icons/inspect/blub.svg";
import SpeedLimiterIcon from "@assets/icons/inspect/speed-limiter.svg";
import style from "@styles/features/inspect/check-control.module.scss";
import csn from "classnames";
import { FC, useState, useMemo } from "react";
import { useAtom } from "jotai";
import { CurrentScanIdAtom, ScanStatusAtom } from "@atoms/study/protocol-scan-atom";
import { match } from "ts-pattern";


export const Bulb: FC<{}> = () => {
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

  return <div className={style.bulb}>
    <div className={csn(style.item, isActive ? style.active : "", "flex a-center")}>
      <div className={style.icon}>  <BulbIcon /> </div>
      <div className={style.title}>{isActive ? "球管工作中" : "球管关闭"}</div>
    </div>
    <div className={csn(style.item, isActive ? style.active : "", "flex a-center")}>
      <div className={style.icon}>  <SpeedLimiterIcon /> </div>
      <div className={style.title}>{isActive ? "限束器已开启" : "限束器关闭"}</div>
    </div>
  </div>
}