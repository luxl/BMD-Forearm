import BulbIcon from "@assets/icons/global/bulb.svg"
import Logout from "@assets/icons/global/logout.svg"
import NetworkIcon from "@assets/icons/global/network.svg"
import SickbedIcon from "@assets/icons/global/sickbed.svg"
import { IsMachineConnectAtom } from "@atoms/user-atom.ts"
import style from "@styles/features/global/footer.module.scss"
import { Popover } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, ReactNode, useEffect, useState } from "react"
import {
  count,
  interval,
  map,
  mergeAll,
  shareReplay,
  window as windowRxjs,
  distinctUntilChanged,
} from "rxjs"
import { deepEqual } from "fast-equals"
import {
  DeviceStatus,
  useDeviceStatusR,
} from "../../signalr/device-status-hook.ts"
import { O, pipe } from "@mobily/ts-belt"
import { match } from "ts-pattern"

export const Footer: FC<{}> = () => {
  const [dateTime, setDateTime] = useState(DateTime.now())

  useEffect(() => {
    const timer = setInterval(() => {
      setDateTime(DateTime.now())
    }, 1000)
    return () => {
      clearInterval(timer)
    }
  }, [dateTime])
  const date = dateTime.toFormat("yyyy/LL/dd HH:mm:ss ")
  const week = dateTime.setLocale("zh").toFormat("EEEE")

  return (
    <div className={csn(style.main, "flex a-center j-between")}>
      <div
        className={style.logout}
        onClick={() => {
          // @ts-ignore
          window.chrome.webview.postMessage("shutdown")
        }}
      >
        <Logout />
      </div>
      <StatusWatcher />
      <div className={style.time}>{date + " " + week}</div>
    </div>
  )
}

export const StatusWatcher: FC = () => {
  const [status, setStatus] = useState<DeviceStatus>()
  const [isMachineConnect, setMachineConnect] = useAtom(IsMachineConnectAtom)
  const status$ = useDeviceStatusR()
  const isExposure = match(status?.Tube)
    .with({ IsTubeOn: true }, () => true)
    .otherwise(() => false)

  useEffect(() => {
    const s = status$.subscribe({
      next(v) {
        setStatus(v)
      },
    })
    const sec = interval(1000)
    const result = status$
      .pipe(
        windowRxjs(sec),
        map((win) => win.pipe(count())),
        mergeAll(),
      )
      .pipe(distinctUntilChanged())
    const c = result.subscribe({
      next(v) {
        if (v === 0) {
          setStatus(undefined)
          setMachineConnect(false)
        } else {
          setMachineConnect(true)
        }
      },
    })
    return () => {
      c.unsubscribe()
      s.unsubscribe()
    }
  }, [status$])

  const isMovement = pipe(
    O.fromNullable(status),
    O.flatMap((s) => O.fromNullable(s.Table?.TableSpeed)),
    O.map((s) => (Math.abs(s) > 0 ? true : false)),
    O.getWithDefault(false),
  )

  return (
    <>
      <div className={csn(style.list, "flex a-center j-center")}>
        <Popover
          content={
            <div style={{ minWidth: 80 }}>
              <div className={"footer-popover"}>
                电压：
                {pipe(
                  O.fromNullable(status),
                  O.flatMap((s) => O.fromNullable(s.Tube?.TubeVoltage)),
                  O.map((s) => s.toFixed(2)),
                  O.getWithDefault("--"),
                  (s) => s.concat(" "),
                )}
                kV
              </div>
              <div className={"footer-popover"}>
                电流：
                {pipe(
                  O.fromNullable(status),
                  O.flatMap((s) => O.fromNullable(s.Tube?.TubeCurrent)),
                  O.map((s) => s.toFixed(2)),
                  O.getWithDefault("--"),
                  (s) => s.concat(" "),
                )}{" "}
                mA
              </div>
            </div>
          }
        >
          <div className={csn(style.item, isExposure ? style.breathe : "")}>
            <BulbIcon />
          </div>
        </Popover>
        <Popover
          content={
            <div>
              <div
                className={"footer-popover flex j-center"}
                style={{ width: 80 }}
              >
                {isMovement ? "运动中" : "禁止"}
              </div>
            </div>
          }
        >
          <div
            className={csn(style.item, isMovement ? style.breatheSickbed : "")}
          >
            <SickbedIcon />
          </div>
        </Popover>
        <Popover>
          <div
            className={csn(style.item, !isMachineConnect ? style.error : "")}
          >
            <NetworkIcon />
          </div>
        </Popover>
      </div>
    </>
  )
}
