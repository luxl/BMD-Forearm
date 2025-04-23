import { IsMobileDevice } from "@features/report/preview"
import { D, pipe } from "@mobily/ts-belt"
import style from "@styles/features/global/footer.module.scss"
import { Timeout } from "ahooks/lib/useRequest/src/types"
import { Button, message, Modal, Popover } from "antd"
import csn from "classnames"
import { atom, useAtom } from "jotai"
import { DateTime } from "luxon"
import { useEffect, useRef, useState } from "react"
import { useForearmBatteryInfoR } from "src/signalr/forearm-battery-info-hook"
import { match, P } from "ts-pattern"
import { useInterval } from "usehooks-ts"

const ReminderTimeAtom = atom<DateTime | null>(null)

export const Electricity = () => {
  const ref = useRef<HTMLDivElement>(null)
  // 充放电状态，Idle, Charging, DisCharging
  const [status, setStatus] = useState<"Idle" | "Charging" | "DisCharging">(
    "Idle",
  )
  const [electricity, setElectricity] = useState(100)
  const batteryInfoConnect$ = useForearmBatteryInfoR()
  const [reminderTime, setReminderTime] = useAtom(ReminderTimeAtom)
  const [time, setTime] = useState(DateTime.now())
  const [isMonitorElectricity, setMonitorElectricity] = useState(0)

  useEffect(() => {
    const s = batteryInfoConnect$.subscribe({
      next(v) {
        setTime(DateTime.now())
        match(pipe(v.BasicInfo, D.isNotEmpty))
          .with(true, () => {
            setStatus(v.BasicInfo.ChargingState)
            v.BasicInfo.StateOfCharge &&
              setElectricity(Math.floor(v.BasicInfo.StateOfCharge * 1000) / 10)
          })
          .otherwise(() => {
            setStatus("Idle")
          })
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [batteryInfoConnect$])

  useInterval(
    () => {
      // console.log(
      //   "断开链接时间：",
      //   DateTime.now().diff(time).as("seconds"),
      //   " s",
      // )
      setStatus("Idle")
    },
    DateTime.now().diff(time).as("seconds") > 5 ? 1000 : null,
  )

  // 充电特效
  useEffect(() => {
    let count = 0
    let timer: Timeout | null = null
    if (status === "Charging") {
      timer = setInterval(() => {
        if (ref.current) {
          count += 1
          if (count > 45) {
            ref.current.classList.remove(csn(style.active))
            count = 0
          } else if (count >= 5) {
            ref.current.className = csn(style.charge, style.active)
          }
        }
      }, 100)
    } else {
      if (ref.current) {
        ref.current.classList.remove(csn(style.active))
      }
      timer && clearInterval(timer)
    }
    return () => {
      timer && clearInterval(timer)
    }
  }, [status])

  // 锂电池放点，3分钟电量低提醒
  useInterval(
    () => {
      setMonitorElectricity((prev) => prev + 1)
    },
    status === "Idle" && electricity < 20 ? 1000 * 180 : null,
  )

  // 电量低提醒
  useEffect(() => {
    // DisCharging 判断是否是锂电池供电
    if (status !== "DisCharging") return
    if (reminderTime && DateTime.now().diff(reminderTime).as("seconds") < 180)
      return
    if (electricity < 20 && electricity > 10) {
      Modal.confirm({
        title: "电量低于20%，请尽快充电！",
        content: (
          <div className="flex a-center j-end" style={{ paddingTop: 16 }}>
            <Button
              type="primary"
              onClick={() => {
                Modal.destroyAll()
                setReminderTime(DateTime.now())
              }}
            >
              知道了
            </Button>
          </div>
        ),
        centered: true,
        footer: null,
      })
    } else if (electricity <= 10) {
      const instance = Modal.confirm({
        title: "电池即将耗尽，系统将自动关机",
        content: (
          <div className="" style={{ paddingTop: 16 }}>
            <div>30s 后将自动关机</div>
            <div className="flex a-center j-end">
              <Button
                type="primary"
                style={{
                  marginTop: 16,
                }}
                onClick={() => {
                  instance.destroy()
                  setReminderTime(DateTime.now())
                  clearInterval(timer)
                }}
              >
                知道了
              </Button>
            </div>
          </div>
        ),
        centered: true,
        footer: null,
      })
      let count = 30
      const timer = setInterval(() => {
        count -= 1
        instance.update({
          content: (
            <div className="" style={{ paddingTop: 16 }}>
              <div>{count}s 后将自动关机</div>
              <div className="flex a-center j-end">
                <Button
                  type="primary"
                  style={{
                    marginTop: 16,
                  }}
                  onClick={() => {
                    Modal.destroyAll()
                    setReminderTime(DateTime.now())
                    clearInterval(timer)
                  }}
                >
                  知道了
                </Button>
              </div>
            </div>
          ),
        })
        if (count <= 0) {
          clearInterval(timer)
          Modal.destroyAll()
          if (IsMobileDevice()) {
            message.warning({
              key: "mobile-device",
              content: "移动端不支持关闭设备",
            })
          } else {
            // @ts-ignore
            window.chrome?.webview?.postMessage("shutdown")
          }
        }
      }, 1000)
    }
  }, [electricity, status, reminderTime, isMonitorElectricity])

  return (
    <Popover
      className={csn("footer-popover flex j-center")}
      content={<div>{electricity}%</div>}
    >
      <div className={csn(style.item, status === "Idle" ? "hidden" : "")}>
        <div
          className={csn(
            style.charge,
            status === "DisCharging" ? style.power : "",
            electricity <= 20 && electricity > 10 ? style.warning : "",
            electricity <= 10 ? style.low : "",
          )}
          ref={ref}
        >
          {[20, 40, 60, 80, 100].map((v) => {
            return (
              <div
                key={v}
                className={csn(
                  style.chargeItem,
                  match(v)
                    .with(
                      P.number.between(0, electricity + 19),
                      () => style.powerItem,
                    )
                    .otherwise(() => ""),
                )}
              ></div>
            )
          })}
        </div>
      </div>
    </Popover>
  )
}
