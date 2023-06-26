import { FC } from "react";
import style from "@styles/features/inspect/current-image.module.scss"
import csn from "classnames"

export const CurrentImage: FC<{}> = () => {
  return <div className={style.main}>
    <div className={style.theme}>当前影像</div>
    <div className={style.image}>图像</div>
  </div>
}