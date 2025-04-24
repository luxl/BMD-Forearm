import { userApiClient } from "@api/user-api"
import { IsLoginAtom } from "@atoms/user-atom"
import style from "@styles/pages/inspect/inspect.module.scss"
import { Modal, message } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useEffect, useState } from "react"
// import { useDeviceStatusR } from "src/signalr/device-status-hook"
import { match } from "ts-pattern"
import { useEventListener, useInterval } from "usehooks-ts"
import { useLocation } from "wouter"
import { CloseCircleFilled } from "@ant-design/icons"

export const DeviceDetection: FC<{
  buttonRef: React.RefObject<HTMLDivElement | null>
}> = (buttonRef) => {
  const [location, setLocation] = useLocation()
  const [isLogin, setIsLogin] = useAtom(IsLoginAtom)
  const [count, setCount] = useState(0)
  const [delay, setDelay] = useState<number>(1000)
  const [isPlaying, setPlaying] = useState<boolean>(true)
  const [open, setOpen] = useState(false)
  // const status$ = useDeviceStatusR()

  const MAX_TIME = 1 * 60 * 60

  useInterval(
    () => {
      setCount(count + 1)
      if (count > MAX_TIME) {
        if (isLogin) {
          logout()
          setPlaying(false)
        }
      }
    },
    isPlaying ? delay : null,
  )

  // useEffect(() => {
  //   const s = status$.subscribe({
  //     next(v) {
  //       match(v.Machine?.MachineState)
  //         .with("emergency_stop", () => {
  //           setOpen(true)
  //         })
  //         .otherwise(() => {
  //           setOpen(false)
  //         })
  //     },
  //   })

  //   return () => {
  //     s.unsubscribe()
  //   }
  // }, [status$])

  useEffect(() => {
    if (isLogin) {
      setPlaying(true)
    }
    return () => {
      setPlaying(false)
    }
  }, [isLogin])

  const onCountChange = () => {
    setCount(0)
  }

  useEventListener("scroll", onCountChange)

  // @ts-ignore
  useEventListener("click", () => onCountChange(), buttonRef)
  useEventListener("keydown", onCountChange)
  useEventListener("wheel", onCountChange)
  useEventListener("pointermove", onCountChange)

  const logout = async () => {
    try {
      await userApiClient
        .logout(undefined)
        .then(() => {
          message.info("您1小时内未有任何操作，已退出登陆状态", 5)
          setLocation("/login", { replace: true })
          setIsLogin(false)
        })
        .catch((err: any) => {
          console.log(err.message)
          message.error("退出登录失败 ")
        })
    } catch (err: any) {
      console.log(err.message)
    }
  }
  return (
    <>
      <Modal
        title=""
        width={560}
        className={csn(style.modal)}
        open={open}
        centered
        closeIcon={false}
        cancelText={null}
        footer={null}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <CloseCircleFilled className={style.icon} />
          <div className={style.title}>紧急停止</div>
          <div className={style.desc}>
            您已触发紧急停止操作，请确认机械和人员安全
          </div>
        </div>
      </Modal>
    </>
  )
}
