import { ImageMask } from "@schema/analysis/analysis-roi-schema"
import { DoubleEnergyImage } from "@schema/protocol/scan-schema"
import { FC } from "react"

export const Image: FC<{
  doubleEnergyImage: DoubleEnergyImage
  imageMask: ImageMask
}> = () => {
  return <div></div>
}
