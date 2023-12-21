import { FC, useEffect } from "react"
import style from "@styles/features/analysis/current-image.module.scss"
import csn from "classnames"
import { Viewer } from "@features/image/viewer"
import { ImageState, TileEnableOptions } from "@features/image/base.ts"
import { mat4 } from "gl-matrix"
import { useAtomValue } from "jotai"
import { FunctionAtom } from "@atoms/system/system-atom"
import { SettingFunctionAtom } from "@atoms/analysis/analysis-atom"
import { HistoryTravel, StateHistory } from "@pages/analysis/analysis.tsx"

export const CurrentImage: FC<{
  scanId: string
  image: ImageState | undefined
  tileAffine: mat4 | undefined
  tileEnableOptions: TileEnableOptions
  compositionImage: ImageState | undefined
  isFullBody: boolean
  showMask: boolean
  viewStateHistory?: HistoryTravel<StateHistory>
  boneStateHistory?: HistoryTravel<StateHistory>
  interestStateHistory?: HistoryTravel<StateHistory>
}> = ({
  scanId,
  image,
  tileAffine,
  tileEnableOptions,
  compositionImage,
  isFullBody,
  showMask,
  viewStateHistory,
  boneStateHistory,
  interestStateHistory,
}) => {
  const analysisFunctions = useAtomValue(SettingFunctionAtom)

  return (
    <div className={style.main}>
      <div className={style.theme}>
        <div className={csn(style.title, style.active)}>当前影像</div>
      </div>
      <div className={csn(style.image, style.border, style.mask)}>
        <div className={showMask ? style.mask : "hidden"}></div>
        {isFullBody &&
        analysisFunctions.analyzeSetting?.bodyCompositionImaging ? (
          <>
            <div className={style.child}>
              <Viewer
                tileId={scanId}
                image={image}
                tileAffine={tileAffine}
                refreshConcern={0}
                tileEnableOptions={tileEnableOptions}
                viewStateHistory={viewStateHistory}
                boneStateHistory={boneStateHistory}
                interestStateHistory={interestStateHistory}
              />
            </div>
            <div className={style.child}>
              <Viewer
                tileId={scanId}
                image={compositionImage}
                tileAffine={tileAffine}
                refreshConcern={0}
                tileEnableOptions={{ ...tileEnableOptions, composition: true }}
                viewStateHistory={viewStateHistory}
                boneStateHistory={boneStateHistory}
                interestStateHistory={interestStateHistory}
              />
            </div>
          </>
        ) : (
          <Viewer
            tileId={scanId}
            image={image}
            tileAffine={tileAffine}
            refreshConcern={0}
            tileEnableOptions={tileEnableOptions}
            viewStateHistory={viewStateHistory}
            boneStateHistory={boneStateHistory}
            interestStateHistory={interestStateHistory}
          />
        )}
      </div>
    </div>
  )
}
