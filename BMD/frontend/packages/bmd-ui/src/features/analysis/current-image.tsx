import { FC } from "react"
import style from "@styles/features/analysis/current-image.module.scss"
import csn from "classnames"
import { Viewer } from "@features/image/viewer"

export const CurrentImage: FC<{ scanId: string }> = ({ scanId }) => {
  return (
    <div className={style.main}>
      <div className={style.theme}>
        <div className={csn(style.title, style.active)}>当前影像</div>
      </div>
      <div className={csn(style.image, style.border)}>
        {/* <Viewer
          tileId={scanId}
          image={image}
          tileAffine={tileAffine}
          refreshConcern={refreshConcern}
        /> */}
      </div>
    </div>
  )
}
