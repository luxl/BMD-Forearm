import { userApiClient } from "@api/user-api.ts"
import BackIcon from "@assets/icons/back.svg"
import BulbIcon from "@assets/icons/global/bulb.svg"
import LogoffIcon from "@assets/icons/global/logoff.svg"
import LogoutIcon from "@assets/icons/global/logout.svg"
import ShutdownIcon from "@assets/icons/global/shutdown.svg"
import {
  CurrentMaskAtom,
  CurrentRoiAtom,
} from "@atoms/analysis/analysis-atom.ts"
import { AcquisitionStatusAtom } from "@atoms/control/forearm-qa-atom.ts"
import { IsLoginAtom, IsMachineConnectAtom } from "@atoms/user-atom.ts"
import style from "@styles/features/global/footer.module.scss"
import { Button, message, Modal } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useRef, useState } from "react"
import { match, P } from "ts-pattern"
import { useOnClickOutside } from "usehooks-ts"
import { useLocation } from "wouter"
import { DeviceStatus } from "../../signalr/device-status-hook.ts"
import { useForearmDeviceStatusR } from "../../signalr/forearm-device-status-hook.ts"
import { Electricity } from "./electricity.tsx"
import { CurrentScanStatusAtom } from "@atoms/study/protocol-scan-atom.ts"
import { IsMobileDevice } from "@features/report/preview.tsx"

export const Footer: FC<{}> = () => {
  const [dateTime, setDateTime] = useState(DateTime.now())
  const [logoutState, setLogoutState] = useState(false)
  const [isClickLogout, setClickLogoutState] = useState(true)
  const [location, setLocation] = useLocation()
  const [, setIsLogin] = useAtom(IsLoginAtom)
  const ref = useRef(null)

  useEffect(() => {
    document.addEventListener(
      "touchstart",
      function (event) {
        if (event.touches.length > 1) {
          event.preventDefault()
        }
      },
      {
        passive: false,
      },
    )
    let lastTouchEnd = 0
    document.documentElement.addEventListener(
      "touchend",
      function (event) {
        let now = Date.now()
        if (now - lastTouchEnd <= 300) {
          event.preventDefault()
        }
        lastTouchEnd = now
      },
      false,
    )
    document.addEventListener("DOMContentLoaded", function () {
      let viewport = document.querySelector('meta[name="viewport"]')
      console.log(viewport)
      // if (!viewport) {
      //     viewport = document.createElement('meta');
      //     viewport.name = 'viewport';
      //     document.head.appendChild(viewport);
      // }
      // viewport.content = 'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no';
    })
  }, [])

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
      label: "退出登录",
      icon: <LogoffIcon />,
      onClick: () => logout(),
    },
    {
      key: "2",
      label: "设备关机",
      icon: <ShutdownIcon />,
      onClick: () => shutdown(),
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
        <div className={"logoutModal"}>
          <div className={"logoutTitle"} style={{ marginBottom: "32px" }}>
            是否退出登录？
          </div>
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
                userApiClient
                  .logout(undefined)
                  .then(() => {
                    setLocation("/login", { replace: true })
                    setIsLogin(false)
                    modal.destroy()
                    message.success("退出登录失败 ")
                  })
                  .catch(() => {
                    message.error("退出登录失败 ")
                  })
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
  const shutdown = () => {
    handleClickOutside()
    const modal = Modal.confirm({
      title: "",
      width: 560,
      centered: true,
      icon: <div></div>,
      className: "logoutModalBox",
      content: (
        <div className={"logoutModal"}>
          <div className={"logoutTitle"} style={{ marginBottom: "32px" }}>
            是否退出设备？
          </div>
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
                if (IsMobileDevice()) {
                  message.warning({
                    key: "mobile-device",
                    content: "移动端不支持关闭设备",
                  })
                } else {
                  // @ts-ignore
                  window.chrome?.webview.postMessage("shutdown")
                }
                modal.destroy()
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
  const machineConnect$ = useForearmDeviceStatusR()
  const [location, setLocation] = useLocation()
  const QaStatus = useAtomValue(AcquisitionStatusAtom)
  const currentRoi = useAtomValue(CurrentRoiAtom)
  const currentMask = useAtomValue(CurrentMaskAtom)
  const currentScanStatus = useAtomValue(CurrentScanStatusAtom)

  // const status$ = useDeviceStatusR()

  // const isExposure = match(status?.Tube)
  //   .with({ IsTubeOn: true }, () => true)
  //   .otherwise(() => false)

  const isExposure = match([currentScanStatus, QaStatus])
    .with(["scanning", P._], [P._, "gather"], () => true)
    .otherwise(() => false)

  useEffect(() => {
    const s = machineConnect$.subscribe({
      next(v) {
        setMachineConnect(v)
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [machineConnect$])

  // useEffect(() => {
  //   const s = status$.subscribe({
  //     next(v) {
  //       setStatus(v)
  //       console.log()
  //     },
  //   })
  //   const sec = interval(1000)
  //   const result = status$
  //     .pipe(
  //       windowRxjs(sec),
  //       map((win) => win.pipe(count())),
  //       mergeAll(),
  //     )
  //     .pipe(distinctUntilChanged())
  //   const c = result.subscribe({
  //     next(v) {
  //       if (v === 0) {
  //         setStatus(undefined)
  //         setMachineConnect(false)
  //       } else {
  //         setMachineConnect(true)
  //       }
  //     },
  //   })
  //   return () => {
  //     c.unsubscribe()
  //     s.unsubscribe()
  //   }
  // }, [status$])

  // const isArmFault = match(status?.Arm?.State)
  //   .with("disconnected", "fault", () => true)
  //   .otherwise(() => false)

  // const isMovement = pipe(
  //   O.fromNullable(status),
  //   O.flatMap((s) => O.fromNullable(s.Table?.TableSpeed)),
  //   O.map((s) => (Math.abs(s) > 0.5 ? true : false)),
  //   O.getWithDefault(false),
  // )
  const backDisable = match([location, QaStatus])
    .with(
      [P.string.includes("/login"), P._],
      [P.string.includes("/home"), P._],
      [P.string.includes("/inspect/patient/"), P._],
      [
        P.string.includes("/control"),
        P.union("gather", "stopping", "finished"),
      ],
      () => true,
    )
    .with([P.string.includes("/analysis/patient/"), P._], () => {
      return match([currentRoi?.EditState, currentMask?.EditState])
        .with(["init", "init"], ["saved", "saved"], () => false)
        .otherwise(() => true)
    })
    .otherwise(() => false)

  const onBack = () => {
    match(location)
      .with(
        P.string.includes("/patient-list"),
        P.string.includes("/control"),
        P.string.includes("/maintenance"),
        P.string.includes("/system"),
        () => {
          setLocation("/home", { replace: true })
        },
      )
      .otherwise(() => {
        setLocation("/patient-list", { replace: true })
      })
  }

  return (
    <>
      <div className={csn(style.list, "flex a-center j-center")}>
        {/* <Popover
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
        > */}
        <div
          className={csn(
            style.item,
            style.bulb,
            isExposure ? style.breathe : "",
          )}
        >
          <BulbIcon />
        </div>
        {/* </Popover> */}
        {/* <Popover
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
        </Popover> */}

        <Electricity />
        <Button
          type="text"
          disabled={backDisable}
          className={csn(style.item, style.back)}
          onClick={() => onBack()}
        >
          <BackIcon />
        </Button>
        {/* <Popover>
          <div
            className={csn(style.item, !isMachineConnect ? style.error : "")}
          >
            <NetworkIcon />
          </div>
        </Popover> */}
      </div>
    </>
  )
}
