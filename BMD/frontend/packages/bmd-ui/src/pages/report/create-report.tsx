import { FC } from "react"
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import { Template } from "@features/report/template"
import { Info } from "@features/report/info"
import { Preview } from "@features/report/preview"
import { Print } from "@features/report/print"

export const Report: FC<{ studyId: string }> = ({ studyId }) => {
  return <div className={csn(style.main, "flex a-center")}>
    <div className={style.left}>
      <Template />
    </div>
    <div className={csn(style.content, "flex a-center")}>
      <div className={csn(style.container, "flex column j-between")}>
        <div className={style.info}>
          <Info />
        </div>
        <div className={style.preview}>
          <Preview />
        </div>
      </div>
      <div className={style.right}>
        <Print />
      </div>
    </div>
  </div>
}