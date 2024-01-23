import {
  CurrentMouseEmpowermentAtom,
  MaskAtom,
} from "@atoms/analysis/analysis-atom"
import { doubleEnergyImageToImageState } from "@features/image/utils"
import { Viewer } from "@features/image/viewer"
import { ImageMask } from "@schema/analysis/analysis-roi-schema"
import { DoubleEnergyImage } from "@schema/protocol/scan-schema"
import { useAtom, useSetAtom } from "jotai"
import { FC, useEffect, useMemo } from "react"

export const Image: FC<{
  doubleEnergyImage: DoubleEnergyImage | undefined
  imageMask: ImageMask
  id: string
}> = ({ doubleEnergyImage, imageMask, id }) => {
  const [mask, setMask] = useAtom(MaskAtom)
  const image = useMemo(() => {
    console.log("16", doubleEnergyImage)
    const r = doubleEnergyImage
      ? doubleEnergyImageToImageState(doubleEnergyImage).bmd
      : undefined
    console.log(r)
    return r
  }, [doubleEnergyImage])
  useEffect(() => {
    setMask((m) => ({
      ...m,
      [id]: { ImageMask: imageMask, EditState: "init" },
    }))
  }, [imageMask])
  const setMouseEmpowerment = useSetAtom(CurrentMouseEmpowermentAtom)
  // useEffect(() => {
  //   setMouseEmpowerment("bone")
  // }, [])
  return (
    <Viewer
      tileId={id}
      image={image}
      tileAffine={image?.meta.affine}
      tileEnableOptions={{
        showMask: true,
        showRoi: true,
        cornerInfo: true,
        qa: true,
      }}
      refreshConcern={0}
    ></Viewer>
  )
}
