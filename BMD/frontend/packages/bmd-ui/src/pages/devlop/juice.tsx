import { imageApiClient } from "@api/image-api"
import {
  CameraRecord,
  CameraRecordAtom,
  ImageData,
} from "@atoms/study/protocol-scan-atom"
import { DrawTargetTile, texture$ } from "@chongming/imagew"
import {
  ImageMeta,
  ImageOrder,
  ImageState,
  OutsideBodyValue,
  TileEnableOptions,
  TileTransform,
  orderNumberToOther,
} from "@features/image/base"
import {
  CornerInfo,
  initCornerInfoSPECT,
} from "@features/image/corner-info/cornor-info"
import { infosElement } from "@features/image/corner-info/info-position"
import { getInfoCollection } from "@features/image/corner-info/utils"
import { LayeredCanvas } from "@features/image/layered-canvas"
import { useDrawable, useWebGL2RenderingContext } from "@features/image/rx-hook"
import { MPRImage } from "@features/image/shader-concern/mpr-image"
import { TileComponent } from "@features/image/tile"
import {
  doubleEnergyImageToImageState,
  parseImageOrder,
} from "@features/image/utils"
import { D, pipe } from "@mobily/ts-belt"
import { identity } from "@mobily/ts-belt/dist/types/Function"
import { useSize } from "ahooks"
import csn from "classnames"
import { mat4, vec2, vec3 } from "gl-matrix"
import { useAtom } from "jotai"
import { unpack } from "msgpackr"
import { useObservable, useObservableState } from "observable-hooks"
import { FC, useEffect, useMemo, useRef, useState } from "react"
import { Observable, ReplaySubject, filter, map } from "rxjs"
import { P, match } from "ts-pattern"
import { useElementSize } from "usehooks-ts"

const GLInit = (gl: WebGL2RenderingContext) => {
  gl.enable(gl.SCISSOR_TEST)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
}

export const Juice: FC<{}> = () => {
  const id = "354ba4d6-5b65-4f42-9d0e-83d3d468ea3c"
  const [images, setImages] = useState<ImageData>(D.makeEmpty())
  const [gl, setCanvas] = useWebGL2RenderingContext(GLInit)
  const [tileAreaRef, { width, height }] = useElementSize()
  const [cameras, setCameras] = useAtom(CameraRecordAtom)

  useEffect(() => {
    const getImg = async () => {
      return await imageApiClient.getDoubleEnergyImageData({
        params: { scanId: id },
        responseType: "arraybuffer",
      })
    }
    getImg()
      .then((img) => {
        const t = doubleEnergyImageToImageState(unpack(img))
        setImages((prev) =>
          pipe(
            prev,
            t.bmd ? D.set<ImageData, string, ImageState>(id, t.bmd) : identity,
            t.composition
              ? D.set<ImageData, string, ImageState>(
                  id + "composition",
                  t.composition,
                )
              : identity,
          ),
        )
      })
      .catch((e) => console.log(e))
  }, [])

  const tileAffine = useMemo(() => {
    if (!!images[id]) {
      return images[id].meta.affine
    } else {
      return undefined
    }
  }, [images])

  const tileEnableOptions = { showMask: true, editMask: true, modify: true }

  const cameras$ = useMemo(() => {
    return new ReplaySubject<CameraRecord>()
  }, [])

  useEffect(() => {
    cameras$.next(cameras)
  }, [cameras])

  useEffect(() => {
    return () => cameras$.unsubscribe()
  }, [])

  return (
    <div>
      <div className="flex a-center" style={{ height: "500px" }}>
        <div
          style={{ height: "500px", width: "500px", border: "1px solid red" }}
        >
          <LayeredCanvas setCanvas={setCanvas}>
            <div
              ref={tileAreaRef}
              className={csn("item")}
              style={{
                width: "100%",
                height: "100%",
              }}
            >
              <div
                key={"122"}
                style={{
                  width: "100%",
                  height: "100%",
                }}
              >
                <TileComponent
                  tileId={id}
                  gl={gl}
                  image={images[id]}
                  tileAffine={tileAffine}
                  defaultDirection="Y"
                  refreshConcern={0}
                  tileEnableOptions={tileEnableOptions}
                />
              </div>
            </div>
          </LayeredCanvas>
        </div>
        <div style={{ height: "100%", width: "50%" }}></div>
      </div>
    </div>
  )
}
const texture = (
  gl: WebGL2RenderingContext,
  meta: ImageMeta,
  buffer: ArrayBuffer,
  order: ImageOrder,
) => {
  const o = orderNumberToOther(order.orderNumber)

  return match([meta.dataType, order.orderType])
    .with(["<i2", P.union("multi", "tomo")], () =>
      texture$.int16ToData3D(
        gl,
        new Int16Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
      ),
    )
    .with(["<u2", P.union("multi", "tomo")], () =>
      texture$.uint16ToData3D(
        gl,
        new Uint16Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
      ),
    )
    .with(["<f4", P.union("multi", "tomo")], () =>
      texture$.float32ToData3D(
        gl,
        new Float32Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
      ),
    )
    .with(
      ["<i2", "single"],
      () =>
        // int16ToData2D(
        //   gl,
        //   new Int16Array(image[1]),
        //   vec2.fromValues(image[0].shape[o[0]!], image[0].shape[o[1]!])
        // )
        texture$.int16ToData3D(
          gl,
          new Int16Array(buffer),
          vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
        ),

      //   texture$.int16ToData3DWithMipmap(gl,
      //     new Int16Array(buffer),
      //     vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),)
    )
    .with(["<u2", "single"], () =>
      texture$.uint16ToData2D(
        gl,
        new Uint16Array(buffer),
        vec2.fromValues(meta.shape[o[0]!], meta.shape[o[1]!]),
      ),
    )
    .with(["<f4", "single"], () =>
      texture$.float32ToData2D(
        gl,
        new Float32Array(buffer),
        vec2.fromValues(meta.shape[o[0]!], meta.shape[o[1]!]),
      ),
    )
    .exhaustive()
}

const Tile: FC<{
  gl: WebGL2RenderingContext | null
  tileId: string
  image: ImageState | undefined
  tileAffine: mat4 | undefined
  defaultDirection: "X" | "Y" | "Z" | "volume"
  refreshConcern: number
  tileEnableOptions: TileEnableOptions
}> = ({
  gl,
  tileId,
  image,
  tileAffine,
  defaultDirection,
  refreshConcern,
  tileEnableOptions,
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const size = useSize(ref)
  const MPRImageI2Drawable = (gl: WebGL2RenderingContext) =>
    new MPRImage(gl, "<i2", OutsideBodyValue.OutSideBodyPetvalue)
  const MPRI2 = useDrawable(gl, MPRImageI2Drawable)
  const [tAffine, setTAffine] = useState<mat4 | undefined>(tileAffine)
  const [cameras, setCameras] = useAtom(CameraRecordAtom)
  const [colorMap, setColormap] = useState<WebGLTexture>()
  const [infoState, setInfoState] = useState<Partial<CornerInfo>>(
    initCornerInfoSPECT(),
  )
  const camera = useMemo(() => cameras[tileId], [cameras])

  const tileTransform$ = useObservable(
    (input$) =>
      input$.pipe(
        map(([gl, camera, tileId]) => {
          if (!gl) {
            return undefined
          }
          if (!camera) {
            return undefined
          }
          const t = DrawTargetTile.fromId(gl, tileId)
          if (!t) {
            return undefined
          }
          t.asDrawTarget()

          const clipClient = t.clipClientMatrix()
          // console.log(clipClient, t)
          const clipWorld = camera.clipWorld(t)
          if (!clipClient) {
            return undefined
          }
          const clientClip = mat4.invert(mat4.create(), clipClient)
          if (!clientClip) {
            return undefined
          }
          // console.log(clientClip)
          const clientWorld = mat4.mul(mat4.create(), clipWorld, clientClip)
          if (!clientWorld) {
            return undefined
          }
          const worldClip = mat4.invert(mat4.create(), clipWorld)
          if (!worldClip) {
            return undefined
          }
          const worldClient = mat4.mul(mat4.create(), clipClient, worldClip)
          if (!worldClient) {
            return undefined
          }

          return {
            clipClient,
            clipWorld,
            clientClip,
            worldClip,
            worldClient,
            clientWorld,
          }
        }),
        filter((x) => !!x),
      ) as Observable<TileTransform>,
    [gl, camera, tileId, refreshConcern, size],
  )
  const tileTransform = useObservableState(tileTransform$)

  useEffect(() => {
    if (!tAffine && tileAffine) {
      setTAffine(tileAffine)
    }
  }, [tileAffine, tAffine])

  const imageTexture = useMemo(() => {
    if (gl && image) {
      return {
        meta: image.meta,
        texture: texture(
          gl,
          image.meta,
          image.buffer,
          parseImageOrder(image.meta, image.modality, image.buffer.byteLength),
        ),
        type: image.modality,
        order: parseImageOrder(
          image.meta,
          image.modality,
          image.buffer.byteLength,
        ),
      }
    }

    return undefined
  }, [gl, image])

  const Imagewindow = useMemo(() => {
    const currentTileWindow = { min: 0, max: 9 }
    return currentTileWindow
  }, [])

  useEffect(() => {
    setInfoState((s) => ({ ...s, instance: "影像不用于诊断" }))
  }, [])

  useEffect(() => {
    if (image) {
      const modality = image.modality
      const o = parseImageOrder(image.meta, modality, image.buffer.byteLength)
      const s = image.meta.shape
      const shape =
        o.orderNumber === 2
          ? `Size: ${s[0]} * ${s[1]}`
          : o.orderNumber === 1
            ? `Size: ${s[0]} * ${s[2]}`
            : `Size: ${s[1]} * ${s[2]}`
      setInfoState((s) => ({ ...s, modality, shape }))
    } else {
      setInfoState((s) => pipe(s, D.deleteKeys(["modality", "shape"])))
    }
  }, [image])

  useEffect(() => {
    if (!gl) {
      return
    }
    const draw = (gl: WebGL2RenderingContext) => {
      const t = DrawTargetTile.fromId(gl, tileId)
      if (!MPRI2) {
        return
      }
      if (!t) {
        return
      }
      if (!imageTexture) {
        return
      }
      if (!camera) {
        return
      }
      if (!colorMap) {
        return
      }
      if (!tAffine) {
        return
      }
      const drawable = MPRI2
      // drawable.draw(
      //   t,
      //   camera,
      //   imageTexture.meta,
      //   Imagewindow,
      //   imageTexture.texture,
      //   colorMap,
      //   tAffine,
      // )
    }
    const t = DrawTargetTile.fromId(gl, tileId)
    if (!t) {
      return
    }

    t.asDrawTarget()
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    // gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    draw(gl)
  }, [gl, camera, imageTexture, MPRI2, colorMap])
  const infoCollection = useMemo(
    () => getInfoCollection(infoState),
    [infoState],
  )
  return (
    <div
      data-tile-id={tileId}
      ref={ref}
      style={{ position: "relative", height: "100%" }}
    >
      {infosElement(infoCollection.bottomLeft)}
      {infosElement(infoCollection.bottomRight)}
      {infosElement(infoCollection.bottom)}
    </div>
  )
}
