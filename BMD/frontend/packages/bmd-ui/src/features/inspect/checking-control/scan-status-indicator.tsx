import { CloseCircleOutlined } from "@ant-design/icons"
import FinishIcon from "@assets/icons/inspect/finish.svg"
import PositionIcon from "@assets/icons/inspect/position.svg"
import ScanIcon from "@assets/icons/inspect/scan.svg"
import { CurrentScanStatusAtom } from "@atoms/study/protocol-scan-atom"
import style from "@styles/features/inspect/check-control.module.scss"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai/react"
import { FC, ReactNode, useEffect, useState } from "react"
import { match } from "ts-pattern"

interface Step {
  title: string
  status: "finish" | "wait" | "process" | "error"
  icon: ReactNode
}
const defaultSteps: Step[] = [
  {
    title: "定位",
    status: "process",
    icon: <PositionIcon />,
  },
  {
    title: "扫描",
    status: "wait",
    icon: <ScanIcon />,
  },
  {
    title: "完成",
    status: "wait",
    icon: <FinishIcon />,
  },
]
export const ScanStatusIndicator: FC<{}> = () => {
  const [steps, setSteps] = useState<Step[]>(defaultSteps)
  const scanStatus = useAtomValue(CurrentScanStatusAtom)

  useEffect(() => {
    match(scanStatus)
      .with("waiting-locating", "relocating", () => {
        if (steps[0] && steps[1] && steps[2]) {
          steps[0].status = "process"
          steps[1].status = "wait"
          steps[2].status = "wait"
        }
      })
      // .with("locating-failed", () => {
      //   if (steps[0] && steps[1] && steps[2]) {
      //     steps[0].status = "error"
      //     steps[1].status = "wait"
      //     steps[2].status = "wait"
      //   }
      // })
      .with("waiting-scanning", "scanning", () => {
        if (steps[0] && steps[1]) {
          steps[0].status = "finish"
          steps[1].status = "process"
        }
      })
      .with("pausing", "paused", () => {
        if (steps[0] && steps[1]) {
          steps[0].status = "finish"
          steps[1].status = "process"
        }
      })
      .with("stopping", () => {})
      .with("succeed", () => {
        if (steps[0] && steps[1] && steps[2]) {
          steps[0].status = "finish"
          steps[1].status = "finish"
          steps[2].status = "finish"
        }
      })
      .with("failed", () => {
        if (steps[0] && steps[1] && steps[2]) {
          steps[0].status = "finish"
          steps[1].status = "finish"
          steps[2].status = "error"
        }
      })
      .exhaustive()
    setSteps([...steps])
  }, [scanStatus])

  return (
    <div className={style.scanProcess}>
      <div className={csn(style.steps, "flex a-center")}>
        {steps.map((v, i) => {
          return (
            <div
              className={csn(
                style.step,
                v.status === "process" ? style.process : "",
                v.status === "wait" ? style.wait : "",
                v.status === "finish" ? style.finish : "",
                v.status === "error" ? style.error : "",
                "flex a-center",
              )}
              key={i}
            >
              <div className={style.icon}>
                {v.status === "error" ? <CloseCircleOutlined /> : v.icon}
              </div>
              <div className={style.title}>{v.title}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
