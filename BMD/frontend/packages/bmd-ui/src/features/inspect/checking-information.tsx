import { FC } from "react";
import style from "@styles/pages/inspect/inspect.module.scss"
import csn from "classnames"

export const CheckingInformation: FC<{}> = () => {
  return <div className={style.information}>
    <div className={style.theme}>检查信息</div>
    <div className={csn(style.info, "flex a-center wrap")}>
      {[1, 1, 1, 1, 1, 1, 1, 1].map((v, i) => {
        return (<div className={csn(style.item, "flex")} key={i}>
          <div className={style.title}>姓名</div>
          <div className={style.desc}>王二</div>
        </div>)
      })}
    </div>
  </div>
}