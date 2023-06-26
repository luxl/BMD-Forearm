import { LoadingOutlined } from '@ant-design/icons';
import PositionIcon from "@assets/icons/inspect/position.svg";
import FinishIcon from "@assets/icons/inspect/finish.svg";
import ScanIcon from "@assets/icons/inspect/scan.svg";
import style from "@styles/features/inspect/check-control.module.scss";
import csn from "classnames";
import { FC, ReactNode } from "react";

const steps: {
  title: string,
  status: "finish" | "wait" | "process" | "error",
  icon: ReactNode,
}[] = [
    {
      title: '定位',
      status: "finish",
      icon: <PositionIcon />,
    },
    {
      title: '扫描',
      status: "process",
      icon: <ScanIcon />,
    },
    {
      title: '完成',
      status: "wait",
      icon: <FinishIcon />,
    },
  ]
export const ScanProcess: FC<{}> = () => {
  return <div className={style.scanProcess}>
    <div className={csn(style.steps, "flex a-center")}>
      {steps.map((v, i) => {
        return (<div
          className={csn(style.step,
            v.status === "process" ? style.process : "",
            v.status === "wait" ? style.wait : "",
            v.status === "finish" ? style.finish : "",
            v.status === "error" ? style.error : "",
            "flex a-center")}
          key={i}>
          <div className={style.icon}>{v.status === "process" ? <LoadingOutlined /> : v.icon}</div>
          <div className={style.title}>{v.title}</div>
        </div>)
      })}
    </div>
  </div>
}