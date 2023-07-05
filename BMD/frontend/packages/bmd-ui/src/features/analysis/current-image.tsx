import { FC } from "react"
import style from "@styles/features/analysis/current-image.module.scss"
import csn from "classnames"

export const CurrentImage: FC<{}> = () => {
  return <div className={style.main}>
    <div className={style.theme}>
      <div className={csn(style.title, style.active)}>当前影像</div>
    </div>
    <div className={style.image}>图像</div>
  </div>
}