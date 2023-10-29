import BulbIcon from "@assets/icons/inspect/blub.svg"
import SpeedLimiterIcon from "@assets/icons/inspect/speed-limiter.svg"
import style from "@styles/features/inspect/check-control.module.scss"
import csn from "classnames"
import { FC, useState, useEffect } from "react"
import { useDeviceStatusR } from "../../../signalr/device-status-hook.ts"
import { O, pipe } from "@mobily/ts-belt"

type TubeBeamStatus = {
  tubeExposing: boolean
  beamOpen: boolean
}

export const ExposureStatusWatcher: FC<{}> = () => {
  const [status, setStatus] = useState<TubeBeamStatus>({
    tubeExposing: false,
    beamOpen: false,
  })
  const deviceStatus = useDeviceStatusR()

  useEffect(() => {
    const s = deviceStatus.subscribe({
      next(v) {
        const isExp = pipe(
          O.fromNullable(v.Tube),
          O.map((s) => s.IsTubeOn),
          O.getWithDefault(false),
        )
        setStatus({
          tubeExposing: isExp,
          beamOpen: isExp,
        })
      },
    })

    return () => s.unsubscribe()
  }, [deviceStatus])

  return (
    <div className={style.bulb}>
      <div
        className={csn(
          style.item,
          status.tubeExposing ? style.active : "",
          "flex a-center",
        )}
      >
        <div className={style.icon}>
          {" "}
          <BulbIcon />{" "}
        </div>
        <div className={style.title}>
          {status.tubeExposing ? "球管工作中" : "球管关闭"}
        </div>
      </div>
      <div
        className={csn(
          style.item,
          status.beamOpen ? style.active : "",
          "flex a-center",
        )}
      >
        <div className={style.icon}>
          {" "}
          <SpeedLimiterIcon />{" "}
        </div>
        <div className={style.title}>
          {status.beamOpen ? "限束器已开启" : "限束器关闭"}
        </div>
      </div>
    </div>
  )
}
