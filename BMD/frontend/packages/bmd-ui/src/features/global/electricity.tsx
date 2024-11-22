import { Button, Modal, Popover } from "antd"
import style from "@styles/features/global/footer.module.scss"
import { useEffect, useRef, useState } from "react"
import csn from "classnames"
import { Timeout } from "ahooks/lib/useRequest/src/types"
import { match, P } from "ts-pattern"
import { clear } from "console"

export const Electricity = () => {
  const ref = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<"power" | "init" | "charge">("power")
  const [electricity, setElectricity] = useState(10)

  useEffect(() => {
    let count = 0
    let timer: Timeout | null = null
    if (status === "charge") {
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

  useEffect(() => {
    if (electricity <= 20 && electricity > 10) {
      Modal.confirm({
        title: "电量低于20%，请尽快充电！",
        content: (
          <div className="flex a-center j-end" style={{ paddingTop: 16 }}>
            <Button type="primary" onClick={() => Modal.destroyAll()}>
              知道了
            </Button>
          </div>
        ),
        centered: true,
        footer: null,
      })
    } else if (electricity <= 10) {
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
                    clearInterval(timer)
                    // @ts-ignore
                    window.chrome.webview.postMessage("shutdown")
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
        }
      }, 1000)
      const instance = Modal.confirm({
        title: "电池即将耗尽，系统将自动关机",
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
                  instance.destroy()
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
      setTimeout(() => {
        clearInterval(timer)
        instance.destroy()
      }, 30 * 1000)
    }
  }, [electricity])

  return (
    <Popover
      className={csn("footer-popover flex j-center")}
      content={<div>{electricity}%</div>}
    >
      <div className={csn(style.item, status === "init" ? "hidden" : "")}>
        <div
          className={csn(
            style.charge,
            status === "power" ? style.power : "",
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
