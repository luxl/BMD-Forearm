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
      <div className={style.logout}>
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

  useEffect(() => {
    const s = status$
      .pipe(distinctUntilChanged((prev, curr) => deepEqual(prev, curr)))
      .subscribe({
        next(v) {
          setStatus(v)
          setMachineConnect(true)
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
        }
      },
    })
    return () => {
      c.unsubscribe()
      s.unsubscribe()
    }
  }, [status$])

  return (
    <>
      <div className={csn(style.list, "flex a-center j-center")}>
        <Popover
          content={
            <div style={{ minWidth: 80 }}>
              <div className={"footer-popover"}>
                电压：{status ? status.TubeVoltage : "-"} kV
              </div>
              <div className={"footer-popover"}>
                电流：{status ? status.TubeCurrent : "-"} mA
              </div>
            </div>
          }
        >
          <div className={style.item}>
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
                {status?.TableSpeed !== 0 ? " 运动中 " : " 静止 "}
              </div>
            </div>
          }
        >
          <div className={style.item}>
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
