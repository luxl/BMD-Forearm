import { FC } from "react";
import style from "@styles/features/inspect/step-line.module.scss"
import SuccessIcon from "@assets/icons/inspect/success.svg"
import PendingIcon from "@assets/icons/inspect/pending.svg"
import csn from "classnames"
import { match } from "ts-pattern";

export interface ScanStepItem {
  title: string,
  status: "success" | "pending" | "created",
  isLine: boolean
  isCurrent: boolean
}
export const StepLine: FC<{ stepList: ScanStepItem[], isShowStatus?: boolean }> = ({ stepList, isShowStatus }) => {
  return <div className={style.main}>
    {stepList.map((v, i) => {
      return (<div className={csn(style.item, v.isCurrent ? style.active : "")} key={i}>
        <div className={style.icon}></div>
        <div className={csn(style.title, v.isLine ? style.line : "", "flex a-center")}>
          <div className={style.titleDesc}>{v.title}</div>
          {isShowStatus ?
            match(v.status)
              .with("success", () => <SuccessIcon />)
              .with("pending", () => <PendingIcon />)
              .otherwise(() => "") : ""}
        </div>
        <div className={style.children}>
          <div className={style.desc}>定位</div>
          <div className={style.desc}>扫描</div>
        </div>
      </div>)
    })}
  </div>
}