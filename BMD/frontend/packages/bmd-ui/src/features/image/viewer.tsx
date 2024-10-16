import { FC, useCallback, useEffect, useMemo, useState } from "react"
import csn from "classnames"
import style from "@styles/features/image-viewer/image-viewer.module.scss"
import { useElementSize } from "usehooks-ts"
import { useAtom, useAtomValue } from "jotai/react"
import {
  InitialDirection,
  ViewWindowRebuildAtom,
} from "@atoms/viewing/view-template-atoms"
import { ReplaySubject } from "rxjs"
import { mat4, vec2, vec3 } from "gl-matrix"
import { css } from "emotion"
import { CameraRecord, CameraRecordAtom } from "@atoms/study/protocol-scan-atom"
import { useWebGL2RenderingContext } from "./drawableHook"
import { ImageState, OutsideBodyValue, TileEnableOptions } from "./base"
import { TileComponent } from "./tile"
import { HistoryTravel, StateHistory } from "@pages/analysis/analysis.tsx"
import { DrawableCanvas } from "@features/inkstone"

import { MPRImage } from "./shader-concern/mprImage/mprImage"
import { DrawMaskRegion } from "./shader-concern/region/maskRegion"
import { DrawCurve } from "./shader-concern/curve/CurveShader"
import { ThickLines } from "./shader-concern/lines/thickLine"
import { MPRImageValue } from "./shader-concern/mpr-image-value"

const GLInit = (gl: WebGL2RenderingContext) => {
  gl.enable(gl.SCISSOR_TEST)
  gl.enable(gl.BLEND)
  // gl.enable(gl.RASTERIZER_DISCARD)
  // gl.enable(gl.SAMPLES);
  // gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  // gl.enable(gl.SAMPLE_COVERAGE);
  // gl.sampleCoverage(0.5, false);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
}

export function Layout(
  xCounts: number,
  divWidth: number,
  divHeight: number,
  heightRadio: number,
) {
  const border = 2 * xCounts * 2
  const xborderRadio = border / divWidth

  const singleGapRadio = 0.01
  const imagesRadio = 1 - xborderRadio - xCounts * singleGapRadio
  // const singleImageRadio = imagesRadio / xCounts;
  const singleImageRadio = 1 / xCounts
  const yborderRadio = border / divHeight

  const TileClassName = css`
    height: 100%;
    width: 100%;
    position: relative;
    top: 0;
    left: 0;
    display: flex;
    background: transparent;
    // margin-left: ${singleGapRadio * 100}%;
    // padding-top: ${singleGapRadio * 100}%;
    // padding-bottom: ${singleGapRadio * 100}%;
    flex-wrap: wrap;
    overflow-y: auto;
    overflow-x: hidden;
    align-content: flex-start;
    flex: auto;
    row-gap: 16px;
    column-gap: 16px;
    box-sizing: border-box;
    & > div {
      width: ${singleImageRadio * 100}%;
      height: ${heightRadio * 100}%;
      // padding: 0.8rem;
      box-sizing: border-box;
      position: relative;
    }
  `
  return TileClassName
}
export interface Tile {
  key: string
  defaultDirection: InitialDirection
}

const ViewerKey = "viewer"

export const Viewer: FC<{
  tileId: string
  image: ImageState | undefined
  tileAffine: mat4 | undefined
  refreshConcern: number
  initialCameraScale?: vec2
  // initalFovEnable?: boolean
  tileEnableOptions: TileEnableOptions
  viewStateHistory?: HistoryTravel<StateHistory>
  boneStateHistory?: HistoryTravel<StateHistory>
  interestStateHistory?: HistoryTravel<StateHistory>
}> = ({
  tileId,
  image,
  tileAffine,
  refreshConcern,
  initialCameraScale,
  // initalFovEnable,
  tileEnableOptions,
  viewStateHistory,
  boneStateHistory,
  interestStateHistory,
}) => {
  const [gl, setCanvas] = useWebGL2RenderingContext(GLInit)

  const drawable = useMemo(
    () =>
      gl
        ? {
            MPRI2: new MPRImage(gl, "<i2"),
            region: new DrawMaskRegion(
              gl,
              "<i2",
              OutsideBodyValue.OutSideBodyCtvalue,
            ),
            fov: new DrawCurve(gl),
            lines: new ThickLines(gl),
            getValue: new MPRImageValue(gl, "<i2"),
          }
        : undefined,
    [gl],
  )

  const [cameras, setCameras] = useAtom(CameraRecordAtom)
  const windowRebuild = useAtomValue(ViewWindowRebuildAtom)

  const [tileAreaRef, { width, height }] = useElementSize()
  const i = useMemo(
    () =>
      image
        ? {
            ...image,
            meta: { ...image.meta, pixelSize: vec3.fromValues(1, 1, 1) },
          }
        : undefined,
    [image],
  )

  const cameras$ = useMemo(() => {
    return new ReplaySubject<CameraRecord>()
  }, [])

  useEffect(() => {
    setCameras((cs) => {
      let x = cs
      Object.keys(cs).forEach((k) => {
        const c = cs[k]!
        const n =
          !windowRebuild[k] || windowRebuild[k]?.thickness === c.thickness
            ? c
            : c?.updateThickness(windowRebuild[k]!.thickness)
        x = { ...cs, [k]: n }
      })
      return x
    })
  }, [windowRebuild])

  useEffect(() => {
    cameras$.next(cameras)
  }, [cameras])

  useEffect(() => {
    return () => cameras$.unsubscribe()
  }, [])

  return (
    <div
      className={csn(style.mageWorkspace, "layer")}
      data-tile-id={ViewerKey}
      style={{ height: "100%", width: "100%" }}
    >
      <DrawableCanvas setCanvas={setCanvas}>
        <div
          ref={tileAreaRef}
          className={csn("item", Layout(1, width ?? 0, height ?? 0, 1))}
        >
          <div key={tileId.concat("_wrapper")} className={"overflow-hidden"}>
            <TileComponent
              tileId={tileId}
              gl={gl}
              image={i}
              tileAffine={tileAffine}
              defaultDirection={"Y"}
              refreshConcern={refreshConcern}
              initialCameraScale={initialCameraScale}
              drawable={drawable}
              // initialFovEnable={initalFovEnable}
              tileEnableOptions={tileEnableOptions}
              viewStateHistory={viewStateHistory}
              boneStateHistory={boneStateHistory}
              interestStateHistory={interestStateHistory}
            ></TileComponent>
          </div>
        </div>
      </DrawableCanvas>
    </div>
  )
}
