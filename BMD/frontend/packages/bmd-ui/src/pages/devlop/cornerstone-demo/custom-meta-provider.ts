import {
  IImage,
  ImagePixelModule,
  ImagePlaneModule,
} from "@cornerstonejs/core/dist/cjs/types"
import { imageApiClient } from "@api/image-api.ts"
import { unpack } from "msgpackr"
import {
  BmdImage,
  BmdImageMeta,
  DoubleEnergyImage,
} from "@schema/protocol/scan-schema.ts"
import { AO, O, pipe } from "@mobily/ts-belt"
import { useEffect } from "react"
import { match } from "ts-pattern"
import { imageLoader, metaData } from "@cornerstonejs/core"

export type MetaDataTypes = "imagePlaneModule" | "imagePixelModule"

const metaCache: Record<string, BmdImageMeta> = {}

const canvas = document.createElement("canvas")

function addMeta(imageId: string, scalingMetaData: BmdImageMeta | undefined) {
  if (scalingMetaData) metaCache[imageId] = scalingMetaData
}

export function getMeta(
  type: string,
  imageId: string,
): ImagePixelModule | ImagePlaneModule | undefined {
  const meta = metaCache[imageId]
  if (!meta) {
    return undefined
  }

  return {
    bitsAllocated: 16,
    bitsStored: 16,
    columnCosines: [0, 1, 0],
    columnPixelSpacing: 1,
    columns: meta.Shape.X,
    frameOfReferenceUID: "",
    highBit: 15,
    imageOrientationPatient: undefined,
    imagePositionPatient: [0, 0, 0],
    modality: "",
    photometricInterpretation: "",
    pixelRepresentation: "",
    pixelSpacing: [1, 1],
    rowCosines: [1, 0, 0],
    rowPixelSpacing: 1,
    rows: meta.Shape.Z,
    samplesPerPixel: 0,
    sliceLocation: 0,
    sliceThickness: 0,
    voiLUTFunction: undefined,
    windowCenter: 150,
    windowWidth: 300,
  }
}

// export async function getImagePromise(
//   csImageId: string,
//   ref: HTMLCanvasElement,
// ) {
//   const scanId = csImageId.split("://")[1]
//   if (!scanId) {
//     return Promise.reject("no scanId found in CornerStoneImageId, wrong schema")
//   }
//   const metaAndPixel = await imageApiClient.getDoubleEnergyImageData({
//     params: { scanId: scanId },
//     responseType: "arraybuffer",
//   })
//   const t = unpack(metaAndPixel) as DoubleEnergyImage
//   const bmdImage = pipe(
//     AO.make(
//       imageApiClient.getDoubleEnergyImageData({
//         params: { scanId: scanId },
//         responseType: "arraybuffer",
//       }),
//     ),
//     AO.map(unpack),
//     AO.map((v) => v as DoubleEnergyImage),
//     AO.map((v) => {
//       addMeta(csImageId, v.BmdImage?.ImageMeta)
//       return v.BmdImage
//     }),
//     AO.map((v) => getImageObject(v, ref, csImageId)),
//   )

//   const r = await bmdImage

//   return match(O.isSome(r))
//     .with(true, () => O.toUndefined(r) as IImage)
//     .otherwise(() => Promise.reject())
// }

// imageId is cornerstone's ImageId (example: schema://sdf/sdf/sdf), not normal uuid
function getImageObject(
  img: BmdImage,
  ref: HTMLCanvasElement,
  imageId: string,
): IImage {
  const buffer = new Int16Array(img.ImageData)
  return {
    color: false,
    columnPixelSpacing: 1,
    columns: img.ImageMeta.Shape.X,
    getCanvas: () => {
      ref.height = 500
      ref.width = 500
      // console.log("get canvas")
      return ref
    },
    getPixelData: () => buffer,
    height: img.ImageMeta.Affine.M33,
    imageId: imageId,
    intercept: 0,
    invert: false,
    maxPixelValue: 500,
    minPixelValue: 0,
    numComps: 1,
    rgba: false,
    rowPixelSpacing: 1,
    rows: img.ImageMeta.Shape.Z,
    sizeInBytes: buffer.byteLength,
    slope: 1,
    voiLUTFunction: "",
    width: img.ImageMeta.Affine.M11,
    windowCenter: 150,
    windowWidth: 300,
  }
}

export function useBmdImageMetaLoader() {
  useEffect(() => {
    metaData.addProvider(getMeta)
  }, [])
}
export function useBmdImageDataLoader() {
  useEffect(() => {
    // imageLoader.registerImageLoader("bmd", (id) => ({
    //   promise: getImagePromise(id, canvas),
    // }))
  }, [])
}
