import { FC } from "react";
import style from "@styles/features/inspect/checking-information.module.scss"
import csn from "classnames"

export const CheckingInformation: FC<{}> = () => {
  return <div className={style.information}>
    <div className={style.theme}>检查信息</div>
    <div className={csn(style.info, "flex a-center wrap")}>
      {[1, 1, 1, 1, 1, 1,].map((v, i) => {
        return (<div className={csn(style.item, "flex")} key={i}>
          <div className={style.title}>姓名</div>
          <div className={style.desc}>王二</div>
        </div>)
      })}
    </div>
    <div className={csn(style.risk, "flex")}>
      <div className={style.title}>风险因素</div>
      <div className={csn(style.list, "flex wrap")}>
        {[1, 2, 3, 4, 5, 6, 6].map((v, i) => {
          return <div className={style.item} key={i}>腰椎脆性骨折</div>
        })}
      </div>
    </div>
    <div className={csn(style.info, style.check, "flex wrap")}>
      {[1, 1, 1, 1].map((v, i) => {
        return (<div className={csn(style.item, "flex")} key={i}>
          <div className={style.title}>检查项目</div>
          <div className={style.desc}>李伯清</div>
        </div>)
      })}
    </div>
  </div >
}