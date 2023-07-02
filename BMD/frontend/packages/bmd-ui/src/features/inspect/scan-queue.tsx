import { FC } from "react";
import style from "@styles/features/inspect/step-line.module.scss"
import SuccessIcon from "@assets/icons/inspect/success.svg"
import PendingIcon from "@assets/icons/inspect/pending.svg"
import csn from "classnames"
import { match } from "ts-pattern";
import { Empty } from "antd";

export interface ScanStepItem {
  title: string,
  id: string,
  status: "success" | "pending" | "created",
  isLine: boolean
  isCurrent: boolean
}

// 扫描队列
export const ScanQueue: FC<{
  stepList: ScanStepItem[],
  isShowStatus: boolean,
  onSelect?: (id: string) => void
}> = ({ stepList, isShowStatus, onSelect }) => {
  return <>
    <div className={style.main}>
      {stepList.map((v, i) => {
        return (<div className={csn(style.item, v.isCurrent ? style.active : "")} key={i}
          onClick={() => onSelect ? onSelect(v.id) : ""}>
          <div className={style.icon}></div>
          <div className={csn(style.title, v.isLine ? style.line : "", "flex a-center")}>
            <div className={style.titleDesc}>{v.title}</div>
            {isShowStatus ?
              match(v.status)
                .with("success", () => <SuccessIcon />)
                .with("pending", () => <PendingIcon />)
                .otherwise(() => <PendingIcon />) : ""}
          </div>
          <div className={style.children}>
            <div className={style.desc}>定位</div>
            <div className={style.desc}>扫描</div>
          </div>
        </div>)
      })}
    </div>
    {stepList.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} /> : ""}
  </>
}