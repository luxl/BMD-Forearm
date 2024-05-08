import { deviceApiClient } from "@api/devide-api.ts"
import BulbIcon from "@assets/icons/global/bulb.svg"
import LogoffIcon from "@assets/icons/global/logoff.svg"
import LogoutIcon from "@assets/icons/global/logout.svg"
import NetworkIcon from "@assets/icons/global/network.svg"
import PoweroffOutlinedIcon from "@assets/icons/global/poweroffOutlined.svg"
import SickbedIcon from "@assets/icons/global/sickbed.svg"
import { IsMachineConnectAtom, IsMachineResetAtom } from "@atoms/user-atom.ts"
import { O, pipe } from "@mobily/ts-belt"
import style from "@styles/features/global/footer.module.scss"
import { Button, Modal, Popover } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useRef, useState } from "react"
import {
  count,
  distinctUntilChanged,
  interval,
  map,
  mergeAll,
  window as windowRxjs,
} from "rxjs"
import { match } from "ts-pattern"
import { useOnClickOutside } from "usehooks-ts"
import { useLocation } from "wouter"
import {
  DeviceStatus,
  useDeviceStatusR,
} from "../../signalr/device-status-hook.ts"

export const Footer: FC<{}> = () => {
  const [dateTime, setDateTime] = useState(DateTime.now())
  const [logoutState, setLogoutState] = useState(false)
  const [isClickLogout, setClickLogoutState] = useState(true)
  const [location] = useLocation()
  const ref = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => {
      setDateTime(DateTime.now())
    }, 1000)
    return () => {
      clearInterval(timer)
    }
  }, [dateTime])

  useEffect(() => {
    let isInspectPage = match(location.includes("/inspect/patient/"))
      .with(true, () => true)
      .otherwise(() => false)
    setClickLogoutState(!isInspectPage)
  }, [location])

  const date = dateTime.toFormat("yyyy/LL/dd HH:mm:ss ")
  const week = dateTime.setLocale("zh").toFormat("EEEE")

  const items = [
    {
      key: "1",
      label: "系统注销",
      icon: <LogoffIcon />,
      onClick: () => logout(),
    },
    {
      key: "2",
      label: "设备关机",
      icon: <PoweroffOutlinedIcon />,
      onClick: () => deviceShutdown(),
    },
  ]
  const logout = () => {
    handleClickOutside()
    const modal = Modal.confirm({
      title: "",
      width: 560,
      centered: true,
      icon: <div></div>,
      className: "logoutModalBox",
      content: (
        <div className={"logoutModal"} style={{ padding: "5.2rem 0" }}>
          <div className={"logoutTitle"}>是否退出系统</div>
          <div className={"logoutDesc"}></div>
          <div className={csn(style.btns, "flex a-center j-center logoutBtns")}>
            <Button
              className={"btn"}
              type="default"
              onClick={() => {
                modal.destroy()
              }}
            >
              取消
            </Button>
            <Button
              className={"btn primary"}
              type="primary"
              onClick={() => {
                modal.destroy()
                // @ts-ignore
                window.chrome.webview.postMessage("shutdown")
              }}
            >
              确认
            </Button>
          </div>
        </div>
      ),
      footer: null,
    })
  }
  const deviceShutdown = () => {
    handleClickOutside()
    Modal.confirm({
      title: "即将关闭骨密度仪控制系统",
      width: 560,
      centered: true,
      className: "logoutModalBox resetModalBox",
      content: "注意：系统关闭后，探测器与球管将断电",
      okText: "关机",
      onOk: () => {
        return new Promise((resolve, reject) => {
          setTimeout(() => {
            deviceApiClient
              .postShutdown(undefined)
              .then(() => {
                // @ts-ignore
                window.chrome.webview.postMessage("shutdown")
                resolve("关机成功")
              })
              .catch(reject)
          }, 2000)
        })
          .then(console.log)
          .catch(() => console.log("关机失败!"))
      },
      onCancel: () => {},
    })
  }

  const handleClickOutside = () => {
    setLogoutState(false)
  }

  useOnClickOutside(ref, handleClickOutside)

  return (
    <div className={csn(style.main, "flex a-center j-between")}>
      <div className={style.logout} ref={ref}>
        <div
          className={csn(
            style.logoutIcon,
            !isClickLogout ? style.disabled : "",
          )}
          onClick={() => {
            if (isClickLogout) {
              if (logoutState) {
                setLogoutState(false)
              } else {
                setLogoutState(true)
              }
            }
          }}
        >
          <LogoutIcon />
        </div>
        <div className={logoutState ? style.logoutBox : "hidden"}>
          {items &&
            items.map((v) => {
              return (
                <div
                  className={csn(style.item, "flex a-center")}
                  key={v.key}
                  onClick={v.onClick}
                >
                  <div className={style.icon}>{v.icon}</div>
                  <div className={style.desc}>{v.label}</div>
                </div>
              )
            })}
        </div>
      </div>
      <StatusWatcher />
      <div className={style.time}>{date + " " + week}</div>
    </div>
  )
}

export const StatusWatcher: FC = () => {
  const [status, setStatus] = useState<DeviceStatus>()
  const [isMachineConnect, setMachineConnect] = useAtom(IsMachineConnectAtom)
  const [isMachineReset, setMachineReset] = useAtom(IsMachineResetAtom)
  const status$ = useDeviceStatusR()
  const isExposure = match(status?.Tube)
    .with({ IsTubeOn: true }, () => true)
    .otherwise(() => false)

  useEffect(() => {
    const s = status$.subscribe({
      next(v) {
        setStatus(v)
        if (v.Arm?.IsResetOk && v.Table?.IsResetOk) {
          setMachineReset(true)
        } else {
          setMachineReset(false)
        }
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

  const isArmFault = match(status?.Arm?.State)
    .with("disconnected", "fault", () => true)
    .otherwise(() => false)

  const isTableMovement = pipe(
    O.fromNullable(status),
    O.flatMap((s) => O.fromNullable(s.Table?.TableSpeed)),
    O.map((s) => (Math.abs(s) > 0.5 ? true : false)),
    O.getWithDefault(false),
  )
  const isArmMovement = pipe(
    O.fromNullable(status),
    O.flatMap((s) => O.fromNullable(s.Arm?.TableSpeed)),
    O.map((s) => (Math.abs(s) > 0.5 ? true : false)),
    O.getWithDefault(false),
  )
  const isMovement = isTableMovement || isArmMovement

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
            <div
              className={csn("footer-popover flex j-center")}
              style={{ width: 80 }}
            >
              {isArmFault
                ? match(status?.Arm?.State)
                    .with("disconnected", () => "断开连接")
                    .with("fault", () => "异常")
                    .otherwise(() => "")
                : isMovement
                  ? "运动中"
                  : "静止"}
            </div>
          }
        >
          <div
            className={csn(
              style.item,
              isMovement ? style.breatheSickbed : "",
              isArmFault ? style.error : "",
            )}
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
