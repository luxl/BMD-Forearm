import { DrawTargetTile, texture$ } from "@chongming/imagew"
import { ColorMapType, colorize } from "./colormap"
import {
  CommandHistoryState,
  ImageMeta,
  ImageOrder,
  ImageState,
  Modality,
  OutsideBodyValue,
  TileEnableOptions,
  TileTransform,
  initialTileTransform,
  orderNumberToOther,
} from "./base"
import { P, match } from "ts-pattern"
import { mat3, mat4, vec2, vec3, vec4 } from "gl-matrix"
import {
  ViewWindowColorizeAtom,
  ViewWindowWindowLevenAtom,
} from "@atoms/viewing/view-template-atoms"
import { RadonCamera, SampleCamera } from "@chongming/imagew/dist/camera"
import { useAtom, useAtomValue, useSetAtom } from "jotai/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { D, F, O, pipe } from "@mobily/ts-belt"
import { initialSampleCamera } from "./camera-affine"
import {
  EMPTY,
  Observable,
  ReplaySubject,
  Subject,
  filter,
  identity,
  map,
  of,
  scan,
  share,
  shareReplay,
  startWith,
  switchMap,
  tap,
  withLatestFrom,
} from "rxjs"
import { CornerInfo, initCornerInfoSPECT } from "./corner-info/cornor-info"
import { getInfoCollection } from "./corner-info/utils"
import { infosElement } from "./corner-info/info-position"
import { ScoutImage2DCorrectGetValue } from "./scout-image2D-corrected-get-value"
import { useDrawable, useObservableLocal } from "./rx-hook"
import {
  CameraRecordAtom,
  updateProtocolByScanParitalAtom,
} from "@atoms/study/protocol-scan-atom"
import { DrawCurve } from "./shader-concern/CurveShader"
import {
  pointsToIndices,
  pointsToLinePoints,
  v2ToV3,
  vec3ToFloat32,
} from "./points"
import { Fov, FovZone } from "./fov"
import {
  BoxDiagonal,
  BoxLRTB,
  boxToCenterSize,
  boxToDiagonal,
} from "./geometry2d-bak/box"
import { Drag, createDrag, initialDrag } from "./interaction-bak/drag"
import { MPRImage } from "./shader-concern/mpr-image"
import { DrawRoiRegion } from "./shader-concern/roiRegion"
import {
  BrushSizeAtom,
  CurrEditAreaAtom,
  CurrentMaskAtom,
  CurrentMouseEmpowermentAtom,
  CurrentRoiAtom,
  CurrentZone,
  RoiAtom,
  TestAtom,
  TileMaskAtom,
  UndoRedoAtom,
  currentAnalysisPatientAtom,
} from "@atoms/analysis/analysis-atom"
import { useHistoryTravel, useMutationObserver, useSize } from "ahooks"
import { CameraRecord } from "@atoms/study/protocol-scan-atom"
import {
  useObservableCallback,
  useObservable,
  useObservableState,
  useSubscription,
  pluckFirst,
} from "observable-hooks"
import {
  editFov,
  makeArray,
  moveCamera,
  parseImageOrder,
  scaleCamera,
} from "./utils"
import { editRoiRegion } from "./roi"
import {
  MouseOnBrush,
  brushColor,
  brushValue,
  isMouseOnBrush,
  isMouseOnRoi,
} from "./empowerment/empowerment"
import { Tools2, editEntities$, onE } from "./interaction/edit"
import { Entity2d, EntityName, EntityOperationMode } from "./tool/entity2d"
import { toGeometry2 } from "./tool/geometry"
import { vec2ToFloat32 } from "./geometry2d/utils"
import { createContiuouseDrag, createSingleDrag } from "./geometry2d/drag"
import {
  EntityRoi,
  entityToRoi,
  roiToEntity,
  world2ToWorld3,
  world3ToWorld2,
} from "./tool/roi"
import { ImageRoi } from "@schema/analysis/analysis-roi-schema"
import { HistoryTravel, StateHistory } from "@pages/analysis/analysis.tsx"
import { ThickLines } from "./shader-concern/thickLine"
import { input } from "./corner-info/window-corner-info"

const roiRegionDrawable = (gl: WebGL2RenderingContext) =>
  new DrawRoiRegion(gl, "<i2", OutsideBodyValue.OutSideBodyCtvalue)

// const MPRImageU2DrawableSpect = (gl: WebGL2RenderingContext) =>
//   new MPRImage(gl, "<u2", OutsideBodyValue.OutSideBodyPetvalue)-
const MPRImageI2Drawable = (gl: WebGL2RenderingContext) =>
  new MPRImage(gl, "<i2", OutsideBodyValue.OutSideBodyPetvalue)
// const MPRImageU2DrawableCT = (gl: WebGL2RenderingContext) =>
//   new MPRImage(gl, "<u2", OutsideBodyValue.OutSideBodyCtvalue)
// const MPRImageI2DrawableCT = (gl: WebGL2RenderingContext) =>
//   new MPRImage(gl, "<i2", OutsideBodyValue.OutSideBodyCtvalue)

const fovDrawable = (gl: WebGL2RenderingContext) => new DrawCurve(gl)
const LinesDrawable = (gl: WebGL2RenderingContext) => new ThickLines(gl)

// const MPRImageI2Drawable2D = (gl: WebGL2RenderingContext) =>
//   new ScoutImage2DCorrectGetValue(
//     gl,
//     "<i2",
//     OutsideBodyValue.OutSideBodyCtvalue,
//   )
const colormapUrl = (name: ColorMapType) => {
  const u = colorize.find((c) => c.name === name)!.url
  return u!
}

const fovPoints = [
  vec3.fromValues(-0.5, 0, -0.5),
  vec3.fromValues(0.5, 0, -0.5),
  vec3.fromValues(0.5, 0, 0.5),
  vec3.fromValues(-0.5, 0, 0.5),
]

const texture = (
  gl: WebGL2RenderingContext,
  meta: ImageMeta,
  buffer: ArrayBuffer,
  order: ImageOrder,
) => {
  // const xx = new WebGLTexture()

  // const texture = gl.createTexture()
  // const x = int16ToData3D(
  //   gl,
  //   new Int16Array(buffer),
  //   vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
  // )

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
        int16ToData3D(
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
export function isMultipleOfFour(num: number): boolean {
  return num % 4 === 0
}

export const needShape3Align = (shape: vec3) => {
  return !(
    isMultipleOfFour(shape[0]) &&
    isMultipleOfFour(shape[1]) &&
    isMultipleOfFour(shape[2])
  )
}
export const needShape2Align = (shape: vec2) => {
  return isMultipleOfFour(shape[0]) && isMultipleOfFour(shape[1])
}
export function int16ToData3D(
  gl: WebGL2RenderingContext,
  data: Int16Array,
  shape: vec3,
) {
  const texture = gl.createTexture()
  if (!texture) {
    throw Error("failed to create texutre")
    // return;
  }

  gl.bindTexture(gl.TEXTURE_3D, texture)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)

  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  // gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  if (needShape3Align(shape)) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R16I,
    shape[0],
    shape[1],
    shape[2],
    0,
    gl.RED_INTEGER,
    gl.SHORT,
    data,
  )
  // gl.generateMipmap(gl.TEXTURE_3D);
  gl.bindTexture(gl.TEXTURE_3D, null)

  return texture
}

export const TileComponent = ({
  gl,
  tileId,
  image,
  tileAffine,
  defaultDirection,
  refreshConcern,
  initialCameraScale,
  // initialFovEnable,
  tileEnableOptions,
  stateHistory,
}: {
  gl: WebGL2RenderingContext | null
  tileId: string
  image: ImageState | undefined
  tileAffine: mat4 | undefined
  defaultDirection: "X" | "Y" | "Z" | "volume"
  refreshConcern: number
  tileEnableOptions: TileEnableOptions
  initialCameraScale?: vec2
  // initialFovEnable?: boolean
  stateHistory: HistoryTravel<StateHistory>
}) => {
  // const MPRU2SPECT = useDrawable(gl, MPRImageU2DrawableSpect)
  const MPRI2 = useDrawable(gl, MPRImageI2Drawable)
  // const MPRU2CT = useDrawable(gl, MPRImageU2DrawableCT)
  // const MPRI2CT = useDrawable(gl, MPRImageI2DrawableCT)
  const fovDraw = useDrawable(gl, fovDrawable)
  const LinesDraw = useDrawable(gl, LinesDrawable)
  const roiRegionDraw = useDrawable(gl, roiRegionDrawable)
  const [mouseOn, setMouseOn] = useState<boolean>(false)
  const mouseEmpowerment = useAtomValue(CurrentMouseEmpowermentAtom)
  const mouseEmpowerment$ = useObservable(pluckFirst, [mouseEmpowerment])

  const brushSize = useAtomValue(BrushSizeAtom)
  const brushSize$ = useObservable(pluckFirst, [brushSize])
  // const [fovEnable, setFovEnable] = useState(false)
  const [scale, setScale] = useState(vec2.fromValues(1, 1))
  const [undoRedoState, setUndoRedoState] = useAtom(UndoRedoAtom)

  const [viewWindowColorize, setViewWindowColorize] = useAtom(
    ViewWindowColorizeAtom,
  )
  const [cameras, setCameras] = useAtom(CameraRecordAtom)

  const camera = useMemo(() => cameras[tileId], [cameras])

  const [tools2, setTools2] = useState<Tools2>({})

  const [currentTool, setCurrentTool] = useState<Entity2d>()
  const [currZone, setCurrZone] = useAtom(CurrentZone)
  const tools2$ = useObservable(pluckFirst, [tools2])

  const [roi, setRoi] = useAtom(RoiAtom)
  const [currentRoi, setCurrentRoi] = useAtom(CurrentRoiAtom)
  const [mouseOnHotzone, setMouseOnHotzone] = useState<string>("none")
  const currentPatient = useAtomValue(currentAnalysisPatientAtom)
  const [currEditArea, setCurrEditArea] = useAtom(CurrEditAreaAtom)

  useEffect(() => {
    return () => {
      setCurrEditArea("")
      stateHistory?.reset()
    }
  }, [])

  useEffect(() => {
    setTools2({})
    O.fold(
      currentRoi,
      (r) => {
        if (image && currentPatient.currentSex) {
          const roi = roiToEntity(
            r.ImageRoi,
            image.meta,
            currentPatient.currentSex,
          )
          setTools2((ts) => ({ ...ts, [roi.id]: roi }))
        }
      },
      () => {},
    )
  }, [currentRoi, image, currentPatient.currentSex])

  // useEffect(() => {
  //   setTools2({
  //     ["demo"]: new RoiDemo(
  //       {
  //         name: EntityName.roiDemo,
  //         box: new BoxCenterSize(
  //           vec2.fromValues(300, 200),
  //           vec2.fromValues(100, 100),
  //         ),
  //         point1: vec2.fromValues(500, 100),
  //         point2: vec2.fromValues(400, 100),
  //       },
  //       "demo",
  //       0,
  //       mat3.create(),
  //     ),
  //     ["line"]: new Measureline(
  //       {
  //         name: EntityName.measureline,
  //         point1: vec2.fromValues(1000, 200),
  //         point2: vec2.fromValues(1100, 300),
  //       },
  //       "line",
  //       1,
  //     ),
  //   })
  // }, [])

  const ref = useRef<HTMLDivElement>(null)
  const size = useSize(ref)
  const camera$ = useObservable(
    (input$) =>
      input$.pipe(
        pluckFirst,
        filter((x) => !!x),
      ) as Observable<SampleCamera>,
    [camera],
  )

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
  const [onDrag, drag$] = useObservableCallback<Drag, vec2>((down$) =>
    down$.pipe(switchMap(createDrag)),
  )

  const singleDrag$ = useObservable(
    (input$) =>
      input$.pipe(
        pluckFirst,
        switchMap((el) =>
          el.current ? createSingleDrag(el.current as HTMLDivElement) : EMPTY,
        ),
      ),
    [ref],
  )
  const dragWorld2$ = useObservable(
    (input$) =>
      input$.pipe(
        switchMap(([d$, t$]) =>
          d$.pipe(
            withLatestFrom(t$),
            map(([d, t]) => {
              const toWorld = (c: vec2) =>
                vec3.transformMat4(
                  vec3.create(),
                  vec3.fromValues(c[0], c[1], 0),
                  t.clientWorld,
                )

              const x = {
                ...d,
                current: world3ToWorld2(toWorld(d.current)),
                second: world3ToWorld2(toWorld(d.second)),
                last: world3ToWorld2(toWorld(d.last)),
                origin: world3ToWorld2(toWorld(d.origin)),
              }
              return x
            }),
          ),
        ),
      ),
    [singleDrag$, tileTransform$],
  )
  const continuousDrag$ = useObservable(
    (input$) =>
      input$.pipe(
        pluckFirst,
        switchMap((el) =>
          el.current
            ? createContiuouseDrag(el.current as HTMLDivElement)
            : EMPTY,
        ),
      ),
    [ref],
  )

  const [dragName, setDragName] = useState(EntityName.roiDemo)
  const dragName$ = useObservable(pluckFirst, [dragName])
  const enableOptions$ = useObservable(pluckFirst, [tileEnableOptions])
  const fixedSize$ = useObservable(
    (input$) =>
      input$.pipe(
        map((i) => {
          if (!i[0] || !camera) {
            return identity<number>
          }
          const t = DrawTargetTile.fromId(i[0], tileId)
          if (!t || t.height === 0 || t.width === 0) {
            return identity<number>
          }
          return deltaFromClientToWorld(t, camera)
        }),
      ),
    [gl, camera],
  )

  const entityEvent$ = useObservable(
    (input$) =>
      input$.pipe(
        switchMap(
          ([
            singleDrag$,
            continuousDrag$,
            tools2$,
            gl,
            mouseEmpowerment$,
            enableOptions$,
            fixedSize$,
          ]) =>
            gl
              ? editEntities$(
                  tools2$,
                  dragName$,
                  singleDrag$,
                  continuousDrag$,
                  mouseEmpowerment$,
                  enableOptions$,
                  fixedSize$,
                )
              : EMPTY,
        ),
      ),
    [
      dragWorld2$,
      continuousDrag$,
      tools2$,
      gl,
      mouseEmpowerment$,
      enableOptions$,
      fixedSize$,
    ],
  )

  useSubscription(entityEvent$, {
    next: (r) => {
      if (!!r.operationOn) {
        // setTools2((ts) => {
        //   const v = { ...ts, [r.operationOn!.id]: r.operationOn! }
        //   if (r.tag === "mouseup" || r.tag === "mouseleave") {
        //     roiStateHistory.setValue(v)
        //   }

        //   return v
        // })
        if (image?.meta) {
          setCurrentRoi((c) => {
            if (r.tag === "mouseup" || r.tag === "mouseleave") {
              stateHistory.setValue({
                ...stateHistory.value,
                roiTools: entityToRoi(r.operationOn! as EntityRoi, image.meta),
              })
            }

            return {
              ImageRoi: entityToRoi(r.operationOn! as EntityRoi, image.meta),
              EditState: "changed",
            }
          })
          // 当前操作区域为感兴趣区
          setCurrEditArea("Interest")

          // setRoi((rs) => {
          //   return {
          //     ...rs,
          //     [r.operationOn!.id]: {
          //       ImageRoi: entityToRoi(r.operationOn! as EntityRoi, image.meta),
          //       EditState: "changed",
          //     },
          //   }
          // })
        }

        // setCurrentTool(r.operationOn)
      }
      if (r.cancelOn) {
        setTools2((ts) => {
          const ns = { ...ts }
          delete ns[r.cancelOn!.id]
          return ns
        })
      }
      if (r.last) {
        setTools2((ts) => {
          const v = { ...ts, [r.last!.id]: r.last! }
          return v
        })
      }

      currZone !== r.hotZone && setCurrZone(r.hotZone)
    },
    error: (e) => {
      console.error(e)
    },
    complete: () => {},
  })

  // useSubscription(drag$, {
  //   next: (x) => {
  //     console.log("drag", x)
  //   },
  //   error: (e) => {
  //     console.error(e)
  //   },
  // })
  const updateProtocolByScanParital = useSetAtom(
    updateProtocolByScanParitalAtom,
  )

  useEffect(() => {
    if (initialCameraScale) setScale(initialCameraScale)
  }, [initialCameraScale])

  // 仅取第一个有效值
  const [tAffine, setTAffine] = useState<mat4 | undefined>(tileAffine)
  useEffect(() => {
    if (!tAffine && tileAffine) {
      setTAffine(tileAffine)
    }
  }, [tileAffine, tAffine])

  const commandHistory = useHistoryTravel<CommandHistoryState>(
    {
      moveCamera: { go: (c: SampleCamera) => c, back: (c: SampleCamera) => c },
      editRoiRegion: { go: (r: Int16Array) => r, back: (r: Int16Array) => r },
    },
    20,
  )

  const [setFov, fov$] = useObservableCallback<Fov>(identity)
  const fov = useObservableState(fov$)

  const windowColorize = useMemo(() => {
    return pipe(
      tileId,
      O.fromNullable,
      O.match(
        (id) => viewWindowColorize[id],
        () => null,
      ),
    )
  }, [viewWindowColorize, tileId])

  const [colorMap, setColormap] = useState<WebGLTexture>()

  useEffect(() => {
    if (windowColorize?.color && gl) {
      const url = colormapUrl(windowColorize.color)
      const image = new Image()
      image.src = new URL(url, import.meta.url).href
      image.addEventListener("load", function (x) {
        if (!gl) {
          return
        }
        const texture = texture$.uint8RGBAImageToTexture2D(gl, image)
        setColormap(texture)
      })
    }
  }, [windowColorize?.color, gl])

  useEffect(() => {
    setViewWindowColorize((s) => ({
      ...s,
      [tileId]: {
        color: s[tileId]?.color
          ? s[tileId]!.color
          : tileId.includes("_volume")
            ? "jet"
            : "gray",
        opacity: 1,
      },
    }))
  }, [tileId])

  const imageTexture = useMemo(() => {
    if (gl && image) {
      const buffer = image.buffer

      return {
        meta: image.meta,
        texture: texture(
          gl,
          image.meta,
          buffer,
          parseImageOrder(image.meta, image.modality, buffer.byteLength),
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

  const [mask, setMask] = useAtom(TileMaskAtom)
  // const maskSubject = useMemo(() => new ReplaySubject<ImageMeta>(), [])
  const mask$ = useObservable(pluckFirst, [mask])

  const maskMeta$ = useObservable(
    (i$) =>
      i$.pipe(
        pluckFirst,
        filter((x) => !!x),
      ) as Observable<ImageMeta>,
    [image?.meta],
  )

  const maskTexture = useMemo(() => {
    if (gl && image && mask) {
      // console.log("mak", mask)
      const x = mask.find((x) => x === 2.0)
      return {
        meta: image.meta,
        texture: texture(
          gl,
          image.meta,
          mask.buffer,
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
  }, [gl, image, mask])

  useEffect(() => {
    if (imageTexture && scale && tAffine) {
      const pixelsize = imageTexture.meta.pixelSize
      const p = match(defaultDirection)
        .with("X", () => pixelsize[0])
        .with("Y", () => pixelsize[1])
        .with("Z", () => pixelsize[2])
        .with("volume", () => 1000)
        .exhaustive()
      const camera = initialSampleCamera(
        scale,
        defaultDirection,
        p,
        imageTexture.order,
        tAffine,
        imageTexture.meta.pixelSize,
      )
      setCameras((cs) => {
        // 在history中初始化camera 和 tileId
        stateHistory?.setValue({
          ...stateHistory.value,
          camera: camera,
          [tileId]: camera,
        })
        return { ...cs, [tileId]: camera }
      })
    }
  }, [imageTexture, tAffine, scale])

  // const cameraSubject = useMemo(() => new Subject<SampleCamera>(), [])

  // useEffect(() => {
  //   if (!camera) {
  //   } else {
  //     cameraSubject.next(camera)
  //   }
  // }, [camera])
  // const brushSize =

  const editRoiRegion$ = useObservable(
    (input$) =>
      input$.pipe(
        switchMap(
          ([
            drag$,
            tileTransform$,
            maskMeta$,
            mouseEmpowerment,
            tileEnableOptions,
            brushSize$,
            mask$,
          ]) =>
            match([tileEnableOptions, mouseEmpowerment])
              .with(
                [
                  P.when((t) => t.roi),
                  P.union("bone", "tissue", "air", "others", "neutral"),
                ],
                () =>
                  drag$.pipe(
                    withLatestFrom(
                      tileTransform$,
                      maskMeta$,
                      brushSize$,
                      of(brushValue(mouseEmpowerment as MouseOnBrush)),
                    ),
                    map(editRoiRegion),
                    withLatestFrom(mask$),
                    map((x) => ({
                      modify: x[0].modify,
                      mask: x[1],
                      tag: x[0].tag,
                    })),
                  ),
              )
              .otherwise(() => EMPTY),
        ),
      ),
    [
      drag$,
      tileTransform$,
      maskMeta$,
      mouseEmpowerment,
      tileEnableOptions,
      brushSize$,
      mask$,
    ],
  )

  useSubscription(editRoiRegion$, {
    next: (m) => {
      if (m.tag === "mouseup" || m.tag === "mouseleave") {
        stateHistory?.setValue({
          ...stateHistory.value,
          mask: m.mask,
        })
      }
      setMask(m.modify)
      // 当前操作区域为骨骼区域
      setCurrEditArea("Bone")
    },
    error: (e) => {
      console.error(e)
    },
    complete: () => {},
  })

  const editCamera$ = useObservable(
    (input$) =>
      input$.pipe(
        switchMap(
          ([
            drag$,
            tileTransform$,
            mouseEmpowerment,
            tileEnableOptions,
            camera$,
            tileId,
          ]) =>
            match([tileEnableOptions, mouseEmpowerment])
              .with([P.when((t) => t.modify), "move"], () =>
                drag$.pipe(
                  withLatestFrom(tileTransform$, camera$),
                  map(([d, t, c]) => ({
                    camera: moveCamera([d, t, c]),
                    tag: d.tag,
                  })),
                  map((x) => ({ camera: x.camera, tileId, tag: x.tag })),
                ),
              )
              .with([P.when((t) => t.modify), "scale"], () =>
                drag$.pipe(
                  withLatestFrom(tileTransform$, camera$),
                  map(([d, t, c]) => ({
                    camera: scaleCamera([d, t, c]),
                    tag: d.tag,
                  })),
                  map((x) => ({ camera: x.camera, tileId, tag: x.tag })),
                ),
              )
              .otherwise(() => EMPTY),
        ),
        share({
          resetOnError: false,
          resetOnComplete: false,
          resetOnRefCountZero: false,
        }),
      ),
    [
      drag$,
      tileTransform$,
      mouseEmpowerment,
      tileEnableOptions,
      camera$,
      tileId,
    ],
  )

  useSubscription(editCamera$, {
    next: (c) => {
      setCameras((cs) => {
        if (c.tag === "mouseleave" || c.tag === "mouseup") {
          stateHistory?.setValue({
            ...stateHistory.value,
            camera: c.camera,
            [c.tileId]: c.camera,
          })
        }
        return {
          ...cs,
          [c.tileId]: c.camera,
        } as CameraRecord
      })
    },
    error: (e) => {
      console.error(e)
    },
    complete: () => {},
  })

  const editFov$ = useObservable(
    (input$) =>
      input$.pipe(
        switchMap(([drag$, tileTransform$, tileEnableOptions, fov$]) =>
          match([tileEnableOptions])
            .with([P.when((t) => t.fov)], () =>
              drag$.pipe(
                tap((x) => console.log("xxxxx", x)),
                withLatestFrom(
                  fov$,
                  // fov$.pipe(startWith(new Fov(new BoxLRTB(1, 100, 1, 100)))),
                ),
                scan(
                  (acc: { fov: Fov; zone: FovZone }, [cur, f]: [Drag, Fov]) => {
                    console.log(acc, cur)
                    return match(cur.tag)
                      .with("mousedown", () => {
                        const zone = f.hotZone(cur.current)
                        console.log("down", zone)
                        return { fov: f, zone }
                      })
                      .with("mousemove", () => {
                        const fov = acc.fov.editOnMove(acc.zone, cur)
                        console.log("move", fov)
                        return { ...acc, fov }
                      })
                      .with(P.union("mouseup", "mouseleave"), () => {
                        return { ...acc, zone: "none" as FovZone }
                      })
                      .exhaustive()
                  },
                  { fov: new Fov(new BoxLRTB(1, 1, 1, 1)), zone: "none" },
                ),
                withLatestFrom(tileTransform$),
                filter(([x, t]) => x.zone !== "none"),
                map(editFov),
                map((x) => ({ ...x, tileId })),
              ),
            )
            .otherwise(() => EMPTY),
        ),
      ),
    [singleDrag$, tileTransform$, tileEnableOptions, fov$, tileId],
  )
  useSubscription(editFov$, {
    next: (f) => {
      updateProtocolByScanParital(f.tileId, f.scanSize)
      setFov(f.fov)
    },
    error: (e) => {
      console.error(e)
    },
    complete: () => {},
  })

  const drawFov$ = useObservable(
    (input$) =>
      input$.pipe(
        switchMap(([drag$, tileEnableOptions, fov$]) =>
          match([tileEnableOptions])
            .with([P.when((t) => t.fov)], () =>
              drag$.pipe(
                scan(
                  (acc: Fov, cur: Drag) => {
                    return match(cur.tag)
                      .with("mousedown", () => {
                        const box = new BoxDiagonal(cur.current, cur.current)
                        return new Fov(box)
                      })
                      .with("mousemove", () => {
                        const b = boxToDiagonal(acc.box)
                        const box = new BoxDiagonal(b.leftTop, cur.current)
                        return new Fov(box, acc.modelMatix)
                      })
                      .with(P.union("mouseup", "mouseleave"), () => {
                        return acc
                      })
                      .exhaustive()
                  },
                  new Fov(new BoxLRTB(1, 1, 1, 1)),
                ),
              ),
            )
            .otherwise(() => EMPTY),
        ),
      ),
    [drag$, tileEnableOptions, fov$],
  )

  // TODO: no new camera
  useEffect(() => {
    // console.log(tAffine, tileTransform, tileId)
    if (tileTransform && tAffine && tileEnableOptions.fov) {
      const points = fovPoints
        .map((p) => vec3.transformMat4(vec3.create(), p, tAffine))
        .map((p) =>
          vec3.transformMat4(vec3.create(), p, tileTransform.worldClient),
        )
        .map((p) => vec2.fromValues(p[0], p[1]))

      const left = points[0]![0]
      const right = points[2]![0]
      const top = points[0]![1]
      const bottom = points[2]![1]

      const box = new BoxLRTB(
        left < right ? left : right,
        left > right ? left : right,
        top < bottom ? top : bottom,
        top > bottom ? top : bottom,
      )
      const b = boxToCenterSize(box)
      // updateProtocolByScanParital(tileId, {
      //   scanLengthMm: b.size[1],
      //   scanWidthMm: b.size[0],
      // })
      setTimeout(() => setFov(new Fov(box, mat3.create())), 1000)
    }
  }, [tileId, tAffine, tileTransform, tileEnableOptions.fov])

  useEffect(() => {
    if (!stateHistory) return
    match(undoRedoState.state)
      .with("undo", () => stateHistory.back())
      .otherwise(() => {})
  }, [undoRedoState])

  // 初始化stateHistory
  useEffect(() => {
    if (
      !stateHistory?.value?.roiTools &&
      currentRoi?.ImageRoi &&
      mask &&
      imageTexture &&
      scale &&
      tAffine
    ) {
      const pixelsize = imageTexture.meta.pixelSize
      const p = match(defaultDirection)
        .with("X", () => pixelsize[0])
        .with("Y", () => pixelsize[1])
        .with("Z", () => pixelsize[2])
        .with("volume", () => 1000)
        .exhaustive()
      const camera = initialSampleCamera(
        scale,
        defaultDirection,
        p,
        imageTexture.order,
        tAffine,
        imageTexture.meta.pixelSize,
      )
      stateHistory.setValue({
        ...stateHistory.value,
        roiTools: currentRoi?.ImageRoi,
        mask,
        camera: camera,
        [tileId]: camera,
      })
    }
  }, [currentRoi?.ImageRoi, mask, imageTexture, scale, tAffine])

  // 撤销之后修Roi
  useEffect(() => {
    // currEditArea有值表示修改过了mask或者roi
    if (!currEditArea || !stateHistory) return
    if (!!stateHistory.value?.roiTools && currEditArea) {
      setCurrentRoi((c) => ({
        ImageRoi: stateHistory.value?.roiTools!,
        EditState: "changed",
      }))
    }
  }, [stateHistory?.value?.roiTools, currEditArea])
  // 撤销之后修改camera和mask
  useEffect(() => {
    if (!currEditArea || !stateHistory) return
    if (!!stateHistory.value?.camera) {
      const camera = stateHistory.value.camera
      setCameras(
        (cs) =>
          ({
            ...cs,
            [tileId]: camera,
          }) as CameraRecord,
      )
    }
    if (!!stateHistory.value?.mask) {
      const mask = stateHistory.value.mask
      setMask(mask)
    }
  }, [stateHistory?.value, currEditArea])

  const tileWindowLevel = useAtomValue(ViewWindowWindowLevenAtom)

  const Imagewindow = useMemo(() => {
    const currentTileWindow = pipe(
      tileWindowLevel,
      D.get(tileId),
      O.getWithDefault({ min: 0, max: 300 }),
    )
    return currentTileWindow
  }, [tileWindowLevel])

  const [infoState, setInfoState] = useState<Partial<CornerInfo>>(
    initCornerInfoSPECT(),
  )
  const infoCollection = useMemo(
    () => getInfoCollection(infoState),
    [infoState],
  )

  useEffect(() => {
    setInfoState((s) => ({ ...s, instance: "影像不用于诊断" }))
  }, [])
  useEffect(() => {
    const w = Imagewindow.max - Imagewindow.min
    const l = (Imagewindow.max + Imagewindow.min) * 0.5
    const windowWidth = `width:${w}`
    const windowLevel = `level:${l}`
    const newInfos = { windowWidth, windowLevel }
    setInfoState((s) => ({ ...s, ...newInfos }))
  }, [Imagewindow])

  useEffect(() => {
    if (image) {
      const modality = image.modality
      const o = parseImageOrder(image.meta, modality, image.buffer.byteLength)
      const s = image.meta.shape
      // const shape =
      //   o.orderNumber === 2
      //     ? `Size: ${s[0]} * ${s[1]}`
      //     : o.orderNumber === 1
      //     ? `Size: ${s[0]} * ${s[2]}`
      //     : `Size: ${s[1]} * ${s[2]}`
      const shape = `Size: ${s[0]} * ${s[2]}`
      console.log(s)
      setInfoState((s) => ({ ...s, modality, shape }))
    } else {
      setInfoState((s) => pipe(s, D.deleteKeys(["modality", "shape"])))
    }
  }, [image])

  useEffect(() => {
    if (!gl) {
      return
    }
    const t = DrawTargetTile.fromId(gl, tileId)
    if (!t || t.height === 0 || t.width === 0) {
      return
    }
    const draw = (gl: WebGL2RenderingContext) => {
      // if (!MPRU2SPECT || !MPRI2SPECT || !MPRI2CT || !MPRU2CT) {
      //   return
      // }
      if (!MPRI2) {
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

      // const drawable = match([imageTexture.meta.dataType, imageTexture.type])
      //   .with(["<i2", P.union("spect", "pet")], () => MPRI2)
      //   .with(["<i2", "ct"], () => MPRI2CT)
      //   .with(["<u2", P.union("pet", "spect")], () => MPRU2SPECT)
      //   .with(["<u2", "ct"], () => MPRU2CT)
      //   .otherwise(() => MPRI2CT)

      const drawable = MPRI2
      drawable.draw(
        t,
        camera,
        imageTexture.meta,
        Imagewindow,
        imageTexture.texture,
        colorMap,
        tAffine,
      )
      if (maskTexture && roiRegionDraw && tileEnableOptions.roi) {
        const isOnBrush = isMouseOnBrush(mouseEmpowerment)
        const color = isOnBrush
          ? brushColor(mouseEmpowerment as MouseOnBrush)
          : vec4.fromValues(0.0, 0.0, 0.0, 1.0)
        const value = isOnBrush
          ? brushValue(mouseEmpowerment as MouseOnBrush)
          : -1
        roiRegionDraw.draw(
          t,
          camera,
          maskTexture.meta,
          maskTexture.texture,
          tAffine,
          // vec4.fromValues(0.0, 1.0, 0, 0.2),
          color,
          value,
          !isOnBrush,
          isOnBrush,
        )
      }

      if (tileEnableOptions.fov && fovDraw && fov && tileTransform) {
        const points = fov
          .getPoints()
          .map((p) => vec2.transformMat3(vec2.create(), p, fov.modelMatix))
          .map((p) =>
            vec3.transformMat4(
              vec3.create(),
              v2ToV3(p),
              tileTransform.clientWorld,
            ),
          )
        fovDraw.draw(
          t,
          camera,
          vec3ToFloat32(pointsToLinePoints(points)),
          vec4.fromValues(0.0, 255.0, 0.0, 1.0),
        )
      }

      if (
        fovDraw &&
        LinesDraw &&
        tileTransform &&
        !isMouseOnBrush(mouseEmpowerment)
      ) {
        Object.keys(tools2).forEach((k) => {
          const model = tools2[k]!
          const color =
            model.id === currentTool?.id
              ? vec4.fromValues(0, 255, 255, 1.0)
              : vec4.fromValues(0, 255.0, 255.0, 0.5)

          const operationMode = match(isMouseOnRoi(mouseEmpowerment))
            .with(true, () => {
              return match(mouseEmpowerment)
                .with("rotate", () => "rotate")
                .with("exclude", () => "general")
                .otherwise(() => "move")
            })
            .otherwise(() => "shown") as EntityOperationMode
          // const operationMode = isMouseOnRoi(mouseEmpowerment)
          //   ? mouseEmpowerment === "rotate"
          //     ? "rotate"
          //     : "move"
          //   : "shown"

          model
            .baseModels(
              tileEnableOptions.composition ? "shown" : operationMode,
              deltaFromClientToWorld(t, camera),
            )
            .forEach((m) => {
              const points = toGeometry2(m.model, model.modelMatrix, m.isHiden)
              const pArray = vec2ToFloat32(points, world2ToWorld3)

              // 高亮当前操作的model
              const isHighlight =
                operationMode !== "shown" &&
                m.group?.includes(currZone) &&
                currZone !== "none"

              const width = deltaFromClientToWorld(t, camera)(2.5)
              const feather = deltaFromClientToWorld(t, camera)(1)

              const { points2, indices } = pointsToIndices(
                points,
                width,
                feather,
              )

              const vertices = vec2ToFloat32(points2, world2ToWorld3)
              LinesDraw.draw(
                t,
                camera,
                vertices,
                indices,
                m.color
                  ? m.color
                  : isHighlight
                    ? vec4.fromValues(149, 222, 100, 1)
                    : color,
                // vec4.fromValues(255, 100, 100, 1),
              )

              // fovDraw.draw(
              //   t,
              //   camera,
              //   pArray,
              //   isHighlight ? vec4.fromValues(149, 222, 100, 1) : color,
              // )

              // .forEach((m) => {
              //   const points = toGeometry2(m.model, model.modelMatrix, m.isHiden)

              // function mergeFloat32Arrays(
              //   arr1: Float32Array,
              //   arr2: Float32Array,
              // ): Float32Array {
              //   const mergedArray = new Float32Array(arr1.length + arr2.length)
              //   mergedArray.set(arr1, 0)
              //   mergedArray.set(arr2, arr1.length)
              //   return mergedArray
              // }
              // const a = model
              //   .baseModels(
              //     isMouseOnRoi(mouseEmpowerment)
              //       ? mouseEmpowerment === "rotate"
              //         ? "rotate"
              //         : "move"
              //       : "shown",
              //   )
              //   .map((cur) => {
              //     const points = toGeometry2(
              //       cur.model,
              //       model.modelMatrix,
              //       cur.isHiden,
              //     )
              //     const pArray = vec2ToFloat32(points, world2ToWorld3)
              //     return pArray
              //   })
              // const l = a.reduce((acc, cur) => acc + cur.length, 0)
              // const pointsToDraw = new Float32Array(l)

              // let i = 0
              // a.forEach((m) => {
              //   pointsToDraw.set(m, i)
              //   i = i + m.length
              // })
            })
        })
      }
    }

    t.asDrawTarget()
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    // gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    draw(gl)
  }, [
    gl,
    camera,
    imageTexture,
    MPRI2,
    // MPRI2CT,
    // MPRU2SPECT,
    // MPRU2CT,
    Imagewindow,
    colorMap,
    refreshConcern,
    fov,
    tileTransform,
    tileEnableOptions.fov,
    fovDraw,
    tAffine,
    maskTexture,
    mouseEmpowerment,
    tools2,
  ])
  const cursor = match(mouseEmpowerment)
    .with("update", () => {
      return match(mouseOnHotzone)
        .with(
          P.when((s) => s.toLowerCase().includes("point")),
          () => {
            return `url("/src/assets/icons/analysis/scale.svg") 10 10, default`
          },
        )
        .with("none", () => "auto")
        .otherwise(
          () => `url("/src/assets/icons/analysis/moveRoi.svg") 10 10, default`,
        )
    })
    .with("rotate", () => {
      return mouseOnHotzone.toLowerCase().includes("rotate")
        ? 'url("/src/assets/icons/analysis/rotate.svg") 10 10, default'
        : "auto"
    })
    .with(
      "scale",
      () => `url("/src/assets/icons/analysis/scale.svg") 10 10, default`,
    )
    .with(
      "move",
      () => `url("/src/assets/icons/analysis/moveRoi.svg") 10 10, default`,
    )
    .otherwise(() => "auto")

  return (
    <div
      data-tile-id={tileId}
      style={{
        position: "relative",
        height: "100%",
        cursor,
      }}
      ref={ref}
      onClick={() => {
        // setSelectedTile(this.tileId);
      }}
      onPointerDown={(down) => {
        onDrag(
          vec2.fromValues(
            parseFloat(down.clientX.toFixed(2)),
            parseFloat(down.clientY.toFixed(2)),
          ),
        )
      }}
      onPointerLeave={(x) => {
        setMouseOn(false)
      }}
      onPointerMove={(move) => {
        if (!gl) {
          return
        }
        const t = DrawTargetTile.fromId(gl, tileId)
        if (!t || t.height === 0 || t.width === 0) {
          return
        }
        if (!camera) {
          return
        }
        if (tileTransform) {
          const toWorld = (c: vec2) =>
            vec3.transformMat4(
              vec3.create(),
              vec3.fromValues(c[0], c[1], 0),
              tileTransform.clientWorld,
            )
          const p = world3ToWorld2(
            toWorld(vec2.fromValues(move.clientX, move.clientY)),
          )
          const mode: EntityOperationMode = match(mouseEmpowerment)
            .with("update", () => "move" as EntityOperationMode)
            .with("rotate", () => "rotate" as EntityOperationMode)
            .otherwise(() => "shown" as EntityOperationMode)
          const z = onE(
            tools2,
            mode,
            deltaFromClientToWorld(t, camera),
          )(p)?.hotZone(p, mode)

          setMouseOnHotzone((s) => (z ? z : "none"))
        }

        setMouseOn(true)

        if (!tileTransform) {
          return
        }

        const client = vec3.fromValues(move.clientX, move.clientY, 0)
        const world = vec3.create()
        vec3.transformMat4(world, client, tileTransform.clientWorld)
        const position = `(${world[0].toFixed(2)},${world[1].toFixed(
          2,
        )},${world[2].toFixed(2)})`
        setInfoState((s) => ({ ...s, position }))
      }}
    >
      {infosElement(infoCollection.bottomLeft)}
      {infosElement(infoCollection.bottomRight)}

      <div
        style={{
          display: mouseOn ? "block" : "none",
        }}
      >
        {infosElement(infoCollection.bottom)}
      </div>

      {/* {infosElement(infoCollection.topLeft)}
      {infosElement(infoCollection.topRight)}
      {infosElement(infoCollection.top)}
      {infosElement(infoCollection.left)}
      {infosElement(infoCollection.right)}
 */}
    </div>
  )
}

const deltaFromClientToWorld =
  (tile: DrawTargetTile, camera: RadonCamera | SampleCamera) =>
  (deltaClient: number) => {
    const start = vec3.fromValues(0, 0, 0)
    const end = vec3.fromValues(deltaClient, 0, 0)

    const clientClip = mat4.invert(mat4.create(), tile.clipClientMatrix())
    const clientWorld = mat4.mul(
      mat4.create(),
      camera.clipWorld(tile),
      clientClip,
    )
    const startWorld = vec3.transformMat4(vec3.create(), start, clientWorld)
    const endWorld = vec3.transformMat4(vec3.create(), end, clientWorld)
    const deltaWorld = vec3.distance(startWorld, endWorld)
    return deltaWorld
  }
