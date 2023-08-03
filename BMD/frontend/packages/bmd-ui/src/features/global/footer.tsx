import { FC, ReactNode, useEffect, useState } from "react"
import style from "@styles/features/global/footer.module.scss"
import csn from "classnames"
import BulbIcon from "@assets/icons/global/bulb.svg"
import SickbedIcon from "@assets/icons/global/sickbed.svg"
import NetworkIcon from "@assets/icons/global/network.svg"
import { Popover } from "antd"
import Logout from "@assets/icons/global/logout.svg"
import { DateTime } from "luxon"
import {
  DeviceStatus,
  useDeviceStatusR,
} from "../../signalr/device-status-hook.ts"
import { shareReplay, window } from "rxjs"

interface Item {
  key: string
  node: ReactNode
  msg?: {
    title: string
    detail: string
  }[]
}
const initList: Item[] = [
  {
    key: "bulb",
    node: <BulbIcon />,
    msg: [
      {
        title: "球管电压",
        detail: "100kv",
      },
      {
        title: "球管电流",
        detail: "50mV",
      },
    ],
  },
  {
    key: "sickbed",
    node: <SickbedIcon />,
  },
  {
    key: "network",
    node: <NetworkIcon />,
  },
]
export const Footer: FC<{}> = () => {
  const [list, setList] = useState<Item[]>(initList)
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
        {/* <Link href="/login"> */}
        <Logout />
        {/* </Link> */}
      </div>
      <StatusWatcher />
      <div className={style.time}>{date + " " + week}</div>
    </div>
  )
}

export const StatusWatcher: FC = () => {
  const [status, setStatus] = useState<DeviceStatus>()
  const status$ = useDeviceStatusR().pipe(shareReplay())

  useEffect(() => {
    const s = status$.subscribe({
      next(v) {
        setStatus(v)
      },
    })

    return () => s.unsubscribe()
  }, [status$])

  return (
    <>
      <div className={csn(style.list, "flex a-center j-center")}>
        <Popover
          content={
            <div>
              <div className={"footer-popover"}>
                电压:{status?.TubeVoltage}kV
              </div>
              <div className={"footer-popover"}>
                电流:{status?.TubeCurrent}mA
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
              <div className={"footer-popover"}>
                {status?.TableSpeed !== 0 ? "运动中" : "静止"}
              </div>
            </div>
          }
        >
          <div className={style.item}>
            <SickbedIcon />
          </div>
        </Popover>
        <Popover>
          <div className={style.item}>
            <NetworkIcon />
          </div>
        </Popover>
      </div>
    </>
  )
}
