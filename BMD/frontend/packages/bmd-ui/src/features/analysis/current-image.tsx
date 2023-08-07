import { FC } from "react"
import style from "@styles/features/analysis/current-image.module.scss"
import csn from "classnames"
import { Viewer } from "@features/image/viewer"
import { ImageState, TileEnableOptions } from "@features/image/base.ts"
import { mat4 } from "gl-matrix"

export const CurrentImage: FC<{
  scanId: string
  image: ImageState | undefined
  tileAffine: mat4 | undefined
  tileEnableOptions: TileEnableOptions
}> = ({ scanId, image, tileAffine, tileEnableOptions }) => {
  return (
    <div className={style.main}>
      <div className={style.theme}>
        <div className={csn(style.title, style.active)}>当前影像</div>
      </div>
      <div className={csn(style.image, style.border)}>
        <Viewer
          tileId={scanId}
          image={image}
          tileAffine={tileAffine}
          refreshConcern={0}
          tileEnableOptions={tileEnableOptions}
        />
      </div>
    </div>
  )
}
