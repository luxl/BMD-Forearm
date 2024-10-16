import { DrawableTile, texture$ } from "@features/inkstone"
import { ColorMapType, colorize } from "./colormap"
import {
  CommandHistoryState,
  ImageMeta,
  ImageOrder,
  ImageState,
  OutsideBodyValue,
  TileEnableOptions,
  TileTransform,
  orderNumberToOther,
} from "./base"
import { P, match } from "ts-pattern"
import { mat3, mat4, vec2, vec3, vec4 } from "gl-matrix"
import {
  ViewWindowColorizeAtom,
  ViewImageWindowAtom,
} from "@atoms/viewing/view-template-atoms"
import { RadonCamera, SampleCamera } from "@features/inkstone"
import { useAtom, useAtomValue, useSetAtom } from "jotai/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import { initialSampleCamera } from "./camera-affine"
import {
  EMPTY,
  Observable,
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
import { CornerInfo, initialSPECTInfo } from "./corner-info/cornorInfo"
import { getInfoPackage } from "./corner-info/infoPacakge"
import { InfosComponent } from "./corner-info/infoLocation"
import { useDrawable } from "./rx-hook"
import {
  CameraRecordAtom,
  ProtocolDetailsAtom,
  getProtocolDetailFromResult,
  updateProtocolByScanParitalAtom,
} from "@atoms/study/protocol-scan-atom"
import { DrawCurve } from "./shader-concern/CurveShader"
import { pointsToIndices } from "./points"
import { Fov, FovZone } from "./fov"
import {
  BoxCenterSize,
  BoxDiagonal,
  BoxLRTB,
  boxPoints,
  boxToDiagonal,
} from "./geometry2d/box"
import { MPRImage } from "./shader-concern/mpr-image"
import { DrawMaskRegion } from "./shader-concern/maskRegion"
import {
  BrushSizeAtom,
  CurrentMaskAtom,
  CurrentMouseEmpowermentAtom,
  CurrentZone,
  RoiAtom,
  TileMaskAtom,
  UndoRedoAtom,
  ValueState,
  currentAnalysisPatientAtom,
  MaskAtom,
  showBoneEdgeAtom,
} from "@atoms/analysis/analysis-atom"
import { useEventEmitter, useHistoryTravel, useSize } from "ahooks"
import { CameraRecord } from "@atoms/study/protocol-scan-atom"
import {
  useObservableCallback,
  useObservable,
  useObservableState,
  useSubscription,
  pluckFirst,
} from "observable-hooks"
import { editFov, moveCamera, parseImageOrder, scaleCamera } from "./utils"
import { editMaskRegion } from "./mask"
import {
  MouseOnBrush,
  brushColor,
  brushValue,
  isMouseOnBrush,
  isMouseOnRoi,
  isMouseOnView,
} from "./empowerment/empowerment"
import { Tools2, editEntities$, onE } from "./interaction/edit"
import { Entity2d, EntityName, EntityOperationMode } from "./tool/entity2d"
import { toGeometry2 } from "./tool/geometry"
import { vec2ToFloat32Array } from "./geometry2d/utils"
import {
  Drag,
  createContiuouseDrag,
  createDragByDown,
  createSingleDrag,
} from "./geometry2d/drag"
import {
  EntityRoi,
  entityToRoi,
  fourPointsToBox,
  roiToEntity,
  vec2ApplyMat3,
  world2ToWorld3,
  world3ToWorld2,
  worldToImageCoord,
} from "./tool/roi"
import { HistoryTravel, StateHistory } from "@pages/analysis/analysis.tsx"
import { ThickLines } from "./shader-concern/thickLine"
import { ImageRoi } from "@schema/analysis/analysis-roi-schema.ts"
import { boxToCenterSize } from "./geometry2d/box"
import { error } from "console"
import { atom } from "jotai"
import { pointToIndices } from "./geometry2d/point"
import { scanFlowApiClient } from "@api/scan-flow"
import { inRange } from "./common"
import { QaCurrentPointAtom } from "@atoms/control/forearm-qa-atom"
import { MPRImageValue } from "./shader-concern/mpr-image-value"
import Rotate from "/src/assets/icons/analysis/rotate.svg?raw"
import Scale from "/src/assets/icons/analysis/scale.svg?raw"
import Move from "/src/assets/icons/analysis/moveRoi.svg?raw"

const roiRegionDrawable = (gl: WebGL2RenderingContext) =>
  new DrawMaskRegion(gl, "<i2", OutsideBodyValue.OutSideBodyCtvalue)

const MPRImageI2Drawable = (gl: WebGL2RenderingContext) =>
  new MPRImage(gl, "<i2")

const MPRImageGetValueDrawable = (gl: WebGL2RenderingContext) =>
  new MPRImageValue(gl, "<i2")

const fovDrawable = (gl: WebGL2RenderingContext) => new DrawCurve(gl)
const LinesDrawable = (gl: WebGL2RenderingContext) => new ThickLines(gl)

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
): WebGLTexture | null => {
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
        // int16ToData3D(
        //   gl,
        //   new Int16Array(buffer),
        //   vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
        // ),
        texture$.int16Tofloat32Data3D(
          gl,
          new Int16Array(buffer),
          vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
        ),
      // int16Tofloat32Data3D
      //   texture$.int16ToData3DWithMipmap(gl,
      //     new Int16Array(buffer),
      //     vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),)
    )
    .with(["<u2", "single"], () =>
      // texture$.uint16ToData2D(
      //   gl,
      //   new Uint16Array(buffer),
      //   vec2.fromValues(meta.shape[o[0]!], meta.shape[o[1]!]),
      // ),
      texture$.uint16Tofloat32Data3D(
        gl,
        new Uint16Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
      ),
    )
    .with(["<f4", "single"], () =>
      texture$.float32ToData3D(
        gl,
        new Float32Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2]),
      ),
    )
    .exhaustive()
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
  viewStateHistory,
  boneStateHistory,
  interestStateHistory,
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
  viewStateHistory?: HistoryTravel<StateHistory>
  boneStateHistory?: HistoryTravel<StateHistory>
  interestStateHistory?: HistoryTravel<StateHistory>
}) => {
  // const MPRU2SPECT = useDrawable(gl, MPRImageU2DrawableSpect)
  const MPRI2 = useDrawable(gl, MPRImageI2Drawable)
  const getValue = useDrawable(gl, MPRImageGetValueDrawable)
  // const MPRU2CT = useDrawable(gl, MPRImageU2DrawableCT)
  // const MPRI2CT = useDrawable(gl, MPRImageI2DrawableCT)
  const fovDraw = useDrawable(gl, fovDrawable)
  const LinesDraw = useDrawable(gl, LinesDrawable)
  const maskRegionDraw = useDrawable(gl, roiRegionDrawable)
  const [mouseOn, setMouseOn] = useState<boolean>(false)
  const [move, setMove] = useState<vec2>()
  const [mouseEmpowerment, setMouseEmpowerment] = useAtom(
    CurrentMouseEmpowermentAtom,
  )
  const mouseEmpowerment$ = useObservable(pluckFirst, [mouseEmpowerment])

  const brushSize = useAtomValue(BrushSizeAtom)
  const brushSize$ = useObservable(pluckFirst, [brushSize])
  const showBoneEdge = useAtomValue(showBoneEdgeAtom)
  // const [fovEnable, setFovEnable] = useState(false)
  const [scale, setScale] = useState(vec2.fromValues(1, 1))

  const [viewWindowColorize, setViewWindowColorize] = useAtom(
    ViewWindowColorizeAtom,
  )
  const [cameras, setCameras] = useAtom(CameraRecordAtom)

  const camera = useMemo(() => cameras[tileId], [cameras])

  const [tools2, setTools2] = useState<Tools2>({})

  const [currentTool, setCurrentTool] = useState<Entity2d>()
  const [currZone, setCurrZone] = useAtom(CurrentZone)
  const tools2$ = useObservable(pluckFirst, [tools2])
  const setQaCurrentPoint = useSetAtom(QaCurrentPointAtom)

  const adjustStartPosition = useCallback(
    (deltaX: number, deltaY: number) =>
      scanFlowApiClient.adjustStartPosition(
        { deltaX, deltaY },
        { params: { scanId: tileId } },
      ),
    [tileId],
  )

  const CurrentRoiAtom = useMemo(
    () =>
      atom(
        (get) => {
          return pipe(get(RoiAtom), D.get(tileId))
        },
        (
          get,
          set,
          data: (
            prev:
              | { ImageRoi: ImageRoi; EditState: ValueState }
              | undefined
              | null,
          ) =>
            | {
                ImageRoi: ImageRoi
                EditState: ValueState
              }
            | undefined
            | null,
        ) => {
          const id = tileId
          const v = get(CurrentRoiAtom)
          set(RoiAtom, (r) => pipe(r, D.set(id, data(v))))
        },
      ),
    [tileId],
  )
  const [currentRoi, setCurrentRoi] = useAtom(CurrentRoiAtom)

  const [mouseOnHotzone, setMouseOnHotzone] = useState<string>("none")
  const currentPatient = useAtomValue(currentAnalysisPatientAtom)
  // 撤销
  const [undoRedoState, setUndoRedoState] = useAtom(UndoRedoAtom)
  const [allHistoryData, setAllHistoryData] = useState<{
    camera: SampleCamera | null
    mask: Int16Array | null
    roiTools: ImageRoi | null
  } | null>(null)

  useEffect(() => {}, [])

  useEffect(() => {
    // setTools2({})
    O.fold(
      currentRoi,
      (r) => {
        if (image && currentPatient.currentSex) {
          const roi = roiToEntity(
            r.ImageRoi,
            image.meta,
            currentPatient.currentSex,
          )
          console.log("342", image, currentRoi, roi)
          setTools2((ts) => ({ [roi.id]: roi }))
        }
      },
      () => {},
    )
  }, [currentRoi, image, currentPatient.currentSex])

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
          const t = DrawableTile.fromId(gl, tileId)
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
            tile: t,
          }
        }),
        filter((x) => !!x),
      ) as Observable<TileTransform>,
    [gl, camera, tileId, refreshConcern, size],
  )
  const tileTransform = useObservableState(tileTransform$)
  const [onDrag, drag$] = useObservableCallback<Drag, vec2>((down$) =>
    down$.pipe(switchMap(createDragByDown)),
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
  const tileId$ = useObservable(pluckFirst, [tileId])

  const fixedSize$ = useObservable(
    (input$) =>
      input$.pipe(
        map((i) => {
          if (!i[0] || !i[1] || !i[2]) {
            return { f: (x: number) => x }
          }
          const t = DrawableTile.fromId(i[0], i[2])
          if (!t || t.height === 0 || t.width === 0) {
            return { f: (x: number) => x }
          }

          return { f: deltaFromClientToWorld(t, i[1]) }
        }),
      ),
    [gl, camera, tileId],
  )
  const fixedSize = useObservableState(fixedSize$)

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
                  singleDrag$.pipe(filter((x) => x.button === 0)),
                  continuousDrag$,
                  mouseEmpowerment$,
                  enableOptions$,
                  fixedSize$.pipe(map((x) => x.f)),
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
      if (!!r.operationOn && image?.meta) {
        setCurrentRoi((c) => {
          if (r.tag === "mouseup" || r.tag === "mouseleave") {
            interestStateHistory?.setValue({
              ...interestStateHistory?.value,
              roiTools: entityToRoi(r.operationOn! as EntityRoi, image.meta),
            })
          }

          return {
            ImageRoi: entityToRoi(r.operationOn! as EntityRoi, image.meta),
            EditState: "changed",
          }
        })
      }

      currZone !== r.hotZone && setCurrZone(r.hotZone)
    },
    error: (e) => {
      console.error(e)
    },
    complete: () => {},
  })

  const updateProtocolByScanParital = useSetAtom(
    updateProtocolByScanParitalAtom,
  )

  useEffect(() => {
    if (initialCameraScale) setScale(initialCameraScale)
  }, [initialCameraScale])

  // 仅取第一个有效值
  const [tAffine, setTAffine] = useState<mat4 | undefined>(tileAffine)

  const tileAffine$ = useObservable(pluckFirst, [tileAffine])
  // useEffect(() => {
  //   if (!tAffine && tileAffine) {
  //     setTAffine(tileAffine)
  //   }
  // }, [tileAffine])

  useEffect(() => {
    setTAffine((_) => image?.meta.affine)
  }, [image])

  const commandHistory = useHistoryTravel<CommandHistoryState>(
    {
      moveCamera: { go: (c: SampleCamera) => c, back: (c: SampleCamera) => c },
      editRoiRegion: { go: (r: Int16Array) => r, back: (r: Int16Array) => r },
    },
    20,
  )
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const scanItem = useMemo(
    () =>
      pipe(
        getProtocolDetailFromResult(protocolDetails),
        O.flatMap((p) =>
          pipe(
            p.scans,
            A.find((s) => s.scan.id === tileId),
            O.map((s) => s.scan),
          ),
        ),
      ),
    [protocolDetails, tileId],
  )
  const scanSize = useMemo(
    () =>
      scanItem?.scanLengthMm && scanItem.scanLengthMm
        ? {
            scanWidthMm: scanItem.scanWidthMm,
            scanLengthMm: scanItem.scanLengthMm,
          }
        : undefined,
    [scanItem?.scanWidthMm, scanItem?.scanLengthMm],
  )

  const [fov, setFov] = useState<Fov>()

  const fov$ = useObservable(pluckFirst, [fov])

  // const [setFov, fov$] = useObservableCallback<Fov>(identity)
  // const fov = useObservableState(fov$)

  const [originFov, setOriginFov] = useState<Fov>()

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
        if (!texture) {
          return
        }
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
        brightness: 0,
        contrast: 1,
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

  const CurrentMaskAtom = useMemo(
    () =>
      atom(
        (get) => {
          return pipe(get(MaskAtom), D.get(tileId))
        },
        (get, set, maskArray: Int16Array) => {
          const prev = get(CurrentMaskAtom)
          pipe(
            prev,
            O.match((v) => {
              const newMask = {
                ImageMask: { ...v.ImageMask, Data: Array.from(maskArray) },
                EditState: "changed",
              }
              set(MaskAtom, (p) => pipe(p, D.set(tileId, newMask)))
            }, F.ignore),
          )
        },
      ),
    [tileId],
  )

  const CurrentTileMaskAtom = useMemo(
    () =>
      atom(
        (get) => {
          return pipe(
            get(CurrentMaskAtom),
            O.map((v) => {
              return v.ImageMask?.Data
                ? Int16Array.from(v.ImageMask.Data)
                : new Int16Array()
            }),
            O.getWithDefault(new Int16Array()),
          )
        },
        (get, set, data: Int16Array | ((prev: Int16Array) => Int16Array)) => {
          const x = O.toUndefined(get(CurrentMaskAtom))

          if (x) {
            set(
              CurrentMaskAtom,
              typeof data === "function"
                ? data(Int16Array.from(x.ImageMask.Data))
                : data,
            )
          }
        },
      ),
    [CurrentMaskAtom],
  )

  const [mask, setMask] = useAtom(CurrentTileMaskAtom)

  // const masks = useAtomValue(MaskAtom)
  // const currentmas
  // useEffect(() => {
  //   console.log("756", mask)
  // }, [mask])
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
      // console.log("747", image, new Int16Array(image.buffer), mask)
      const x = mask.find((x) => x === 2.0)
      return {
        meta: { ...image.meta, dataType: "<i2" } as ImageMeta,
        texture: texture$.int16ToData3D(
          gl,
          new Int16Array(mask.buffer),
          vec3.fromValues(
            image.meta.shape[0],
            image.meta.shape[1],
            image.meta.shape[2],
          ),
        ),
        type: image.modality,
        order: parseImageOrder(
          image.meta,
          image.modality,
          image.buffer.byteLength,
        ),
      }

      // return {
      //   meta: image.meta,
      //   texture: texture$.float32ToData3D(
      //     gl,
      //     new Float32Array(mask.buffer),
      //     vec3.fromValues(
      //       image.meta.shape[0],
      //       image.meta.shape[1],
      //       image.meta.shape[2],
      //     ),
      //   ),
      //   type: image.modality,
      //   order: parseImageOrder(
      //     image.meta,
      //     image.modality,
      //     image.buffer.byteLength,
      //   ),
      // }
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
      let camera = initialSampleCamera(
        scale,
        defaultDirection,
        p,
        imageTexture.order,
        tAffine,
        imageTexture.meta.pixelSize,
      )
      // if (tileEnableOptions.qa) {
      //   const rotatePoint = vec3.transformMat4(
      //     vec3.create(),
      //     vec3.fromValues(0, 0, 0),
      //     tAffine,
      //   )
      //   // console.log("1211", rotatePoint)
      //   const translation = mat4.fromTranslation(
      //     mat4.create(),
      //     vec3.clone(rotatePoint),
      //   )
      //   const translationInverse = mat4.invert(mat4.create(), translation)

      //   const rotation = mat4.fromYRotation(mat4.create(), -Math.PI * 0.5)
      //   const result = mat4.mul(mat4.create(), translation, rotation)
      //   mat4.mul(result, result, translationInverse)
      //   const c = mat4.mul(mat4.create(), result, camera.camera)
      //   camera = camera.updateCameraMatrix(c) as SampleCamera
      // }
      setCameras((cs) => ({ ...cs, [tileId]: camera }))
    }
  }, [imageTexture, tAffine, scale, tileEnableOptions.qa])

  const editMaskRegion$ = useObservable(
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
            fixedSize$,
          ]) =>
            match([tileEnableOptions, mouseEmpowerment])
              .with(
                [
                  P.when((t) => t.editMask),
                  P.union("bone", "tissue", "air", "others", "neutral"),
                ],
                () =>
                  drag$.pipe(
                    withLatestFrom(
                      tileTransform$,
                      maskMeta$,
                      brushSize$,
                      of(brushValue(mouseEmpowerment as MouseOnBrush)),
                      fixedSize$.pipe(map((x) => x.f)),
                    ),
                    map(editMaskRegion),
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
      fixedSize$,
    ],
  )

  useSubscription(editMaskRegion$, {
    next: (m) => {
      if (m.tag === "mouseup" || m.tag === "mouseleave") {
        boneStateHistory?.setValue({
          ...boneStateHistory.value,
          mask: m.mask,
        })
      }
      setMask(m.modify)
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
              .with([P.when((t) => t.cameraModify), "move"], () =>
                drag$.pipe(
                  withLatestFrom(tileTransform$, camera$),
                  map(([d, t, c]) => ({
                    camera: moveCamera([d, t, c]),
                    tag: d.tag,
                  })),
                  map((x) => ({ camera: x.camera, tileId, tag: x.tag })),
                ),
              )
              .with([P.when((t) => t.cameraModify), "scale"], () =>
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

  useEffect(() => {
    if (tileEnableOptions.qa) {
    }
  }, [tileEnableOptions.qa])
  useSubscription(editCamera$, {
    next: (c) => {
      setCameras((cs) => {
        if (c.tag === "mouseleave" || c.tag === "mouseup") {
          viewStateHistory?.setValue({
            ...viewStateHistory.value,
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
        switchMap(([drag$, fov$, fixedSize$, camera$, t$]) =>
          match([tileEnableOptions])
            .with([P.when((t) => t.editFov)], () =>
              drag$.pipe(
                filter((x) => x.button === 0),
                withLatestFrom(
                  fov$.pipe(filter((f) => f !== undefined)) as Observable<Fov>,
                  fixedSize$.pipe(map((x) => x.f)),

                  camera$,
                  t$,
                ),
                scan(
                  (
                    acc: { fov: Fov; zone: FovZone; isUp: boolean },
                    [cur, f, fixed, c, t]: [
                      Drag,
                      Fov,
                      (x: number) => number,
                      SampleCamera | undefined,
                      TileTransform,
                    ],
                  ) => {
                    return match(cur.tag)
                      .with("mousedown", () => {
                        const zone = f.hotZone(cur.current, fixed)
                        return { fov: f, zone, isUp: false }
                      })
                      .with("mousemove", () => {
                        let fov: Fov
                        if (c) {
                          const translation = world3ToWorld2(
                            mat4.getTranslation(vec3.create(), c.camera),
                          )
                          const size = c.size

                          const toWorld = (c: vec2) =>
                            vec3.transformMat4(
                              vec3.create(),
                              vec3.fromValues(c[0], c[1], 0),
                              t.clientWorld,
                            )
                          const lt = world3ToWorld2(
                            toWorld(
                              vec2.fromValues(
                                t.tile.rect.left,
                                t.tile.rect.top,
                              ),
                            ),
                          )
                          const rb = world3ToWorld2(
                            toWorld(
                              vec2.fromValues(
                                t.tile.rect.right,
                                t.tile.rect.bottom,
                              ),
                            ),
                          )

                          // const lt= vec3.fromValues()  t.clientWorld

                          const sort = (low: number, high: number) =>
                            low < high
                              ? vec2.fromValues(low, high)
                              : vec2.fromValues(high, low)

                          fov = acc.fov.editOnMove(acc.zone, cur, {
                            x: sort(lt[0], rb[0]),
                            y: sort(lt[1], rb[1]),
                          })
                        } else {
                          fov = acc.fov.editOnMove(acc.zone, cur)
                        }

                        return { ...acc, fov, isUp: false }
                      })
                      .with(P.union("mouseup", "mouseleave"), () => {
                        return { ...acc, isUp: true }
                      })
                      .exhaustive()
                  },
                  {
                    fov: new Fov(new BoxLRTB(1, 1, 1, 1)),
                    zone: "none",
                    isUp: false,
                  },
                ),
                filter((x) => x.zone !== "none"),
                // withLatestFrom(tileTransform$),
                // filter(([x, t]) => x.zone !== "none"),
                // map(editFov),
              ),
            )
            .otherwise(() => EMPTY),
        ),
      ),
    [dragWorld2$, fov$, fixedSize$, camera$, tileTransform$],
  )
  useSubscription(dragWorld2$, {
    next: (value) => {
      if (value.button === 1) {
        // 根据current 和 last 的差值，调整窗宽窗位
        const delta = vec2.sub(vec2.create(), value.current, value.last)
        setTileWindowLevel((v) => {
          const prev = v[tileId] ?? { min: 0, max: 200 }

          const w =
            prev.max - prev.min + Math.abs(delta[0]) / (delta[0] ? delta[0] : 1)
          const l =
            (prev.max + prev.min) * 0.5 +
            Math.abs(delta[1]) / (delta[1] ? delta[1] : 1)

          return {
            ...v,
            [tileId]: {
              ...prev,
              max: l + 0.5 * w,
              min: l - 0.5 * w,
            },
          }
        })
      }
    },
    error: (e) => {
      console.error(e)
    },
    complete: () => {},
  })

  useEffect(() => {
    if (image) {
      const w = image.meta.minMax.max - image.meta.minMax.min
      const min = image.meta.minMax.min
      const max = image.meta.minMax.max

      setTileWindowLevel((v) => ({
        ...v,
        [tileId]: { min, max },
      }))
    }
  }, [tileId, image])
  useSubscription(editFov$, {
    next: (f) => {
      if (tileEnableOptions.editFov) {
        const current = boxPoints(f.fov.box).map(
          vec2ApplyMat3(f.fov.modelMatix),
        ) as [vec2, vec2, vec2, vec2]

        const scanLengthMm = Math.abs(current[1][1] - current[2][1])
        const scanWidthMm = Math.abs(current[0][0] - current[1][0])

        if (
          Math.abs(scanLengthMm - (scanSize ? scanSize.scanLengthMm : 0)) >=
            0.01 ||
          Math.abs(scanWidthMm - (scanSize ? scanSize.scanWidthMm : 0)) >= 0.01
        ) {
          updateProtocolByScanParital(tileId, { scanLengthMm, scanWidthMm })
        }

        if (f.isUp && originFov) {
          console.log(tileEnableOptions)
          const origin = boxPoints(originFov.box).map(
            vec2ApplyMat3(originFov.modelMatix),
          ) as [vec2, vec2, vec2, vec2]

          const originStart = tileEnableOptions.backwardsScan
            ? vec2.scale(
                vec2.create(),
                vec2.add(vec2.create(), origin[0], origin[1]),
                0.5,
              )
            : vec2.scale(
                vec2.create(),
                vec2.add(vec2.create(), origin[2], origin[3]),
                0.5,
              )
          const currentStart = tileEnableOptions.backwardsScan
            ? vec2.scale(
                vec2.create(),
                vec2.add(vec2.create(), current[0], current[1]),
                0.5,
              )
            : vec2.scale(
                vec2.create(),
                vec2.add(vec2.create(), current[2], current[3]),
                0.5,
              )

          // const deltaX = current[0][0] - origin[0][0]
          // const deltaY = current[0][1] - origin[0][1]
          const deltaX = tileEnableOptions.inverseCamera
            ? originStart[0] - currentStart[0]
            : currentStart[0] - originStart[0]
          const deltaY = tileEnableOptions.inverseCamera
            ? originStart[1] - currentStart[1]
            : currentStart[1] - originStart[1]

          console.log(deltaX, deltaY)
          setOriginFov(f.fov)
          adjustStartPosition(deltaX, deltaY)
            .then((x) => {
              // console.log(x)
            })
            .catch((e) => {
              console.error(e)
            })
        }
        setFov(f.fov)
      }
    },
    error: (e) => {
      console.error(e)
    },
    complete: () => {},
  })

  useEffect(() => {
    setFov((f) => {
      if (!f || !scanSize) {
        return undefined
      }
      const box = boxToCenterSize(f.box)
      return new Fov(
        new BoxCenterSize(
          box.center,
          vec2.fromValues(scanSize.scanWidthMm, scanSize.scanLengthMm),
          box.modelMatrix,
        ),
        f.modelMatix,
      )
    })
  }, [scanSize])
  const drawFov$ = useObservable(
    (input$) =>
      input$.pipe(
        switchMap(([drag$, tileEnableOptions, fov$]) =>
          match([tileEnableOptions])
            .with([P.when((t) => t.editFov)], () =>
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
    if (tileTransform && tAffine && tileEnableOptions.editFov) {
      const points = fovPoints
        .map((p) => vec3.transformMat4(vec3.create(), p, tAffine))
        // .map((p) =>
        //   vec3.transformMat4(vec3.create(), p, tileTransform.worldClient),
        // )
        .map((p) => vec2.fromValues(p[0], p[2])) as [vec2, vec2, vec2, vec2]

      const box = boxToDiagonal(
        fourPointsToBox({
          p1: points[0],
          p2: points[1],
          p3: points[2],
          p4: points[3],
        }),
      )

      // const left = points[0]![0]
      // const right = points[2]![0]
      // const top = points[0]![1]
      // const bottom = points[2]![1]

      // const box = new BoxLRTB(
      //   left < right ? left : right,
      //   left > right ? left : right,
      //   top < bottom ? top : bottom,
      //   top > bottom ? top : bottom,
      // )

      setOriginFov((s) => new Fov(box, mat3.create()))
      setTimeout(() => setFov(new Fov(box, mat3.create())), 1000)
    }
  }, [tileId, tAffine, tileTransform, tileEnableOptions.editFov])

  // 初始化stateHistory
  useEffect(() => {
    if (
      viewStateHistory?.value?.mouseEmpowerment ||
      boneStateHistory?.value?.mouseEmpowerment ||
      interestStateHistory?.value?.mouseEmpowerment
    ) {
      return
    }

    let camera: SampleCamera | null = null

    if (imageTexture && scale && tAffine) {
      const pixelsize = imageTexture.meta.pixelSize
      const p = match(defaultDirection)
        .with("X", () => pixelsize[0])
        .with("Y", () => pixelsize[1])
        .with("Z", () => pixelsize[2])
        .with("volume", () => 1000)
        .exhaustive()
      camera = initialSampleCamera(
        scale,
        defaultDirection,
        p,
        imageTexture.order,
        tAffine,
        imageTexture.meta.pixelSize,
      )
    }

    setAllHistoryData({
      camera: camera,
      mask: mask,
      roiTools: currentRoi?.ImageRoi || null,
    })
  }, [currentRoi?.ImageRoi, mask, imageTexture, scale, tAffine])

  useEffect(() => {
    match(undoRedoState.state)
      .with("undo", () => {
        if (
          isMouseOnView(mouseEmpowerment) &&
          viewStateHistory &&
          viewStateHistory?.backLength > 1
        ) {
          viewStateHistory.back()
        }
        if (
          isMouseOnBrush(mouseEmpowerment) &&
          boneStateHistory &&
          boneStateHistory.backLength > 1
        ) {
          boneStateHistory.back()
        }
        if (
          isMouseOnRoi(mouseEmpowerment) &&
          interestStateHistory &&
          interestStateHistory?.backLength > 1
        ) {
          interestStateHistory.back()
        }
      })
      .otherwise(() => {})
  }, [undoRedoState])

  // 撤销之后修改camera
  useEffect(() => {
    if (
      viewStateHistory &&
      undoRedoState.state === "undo" &&
      isMouseOnView(mouseEmpowerment)
    ) {
      const camera = viewStateHistory.value?.camera ?? allHistoryData?.camera

      setCameras(
        (cs) =>
          ({
            ...cs,
            [tileId]: camera,
          }) as CameraRecord,
      )
    }
  }, [viewStateHistory?.value?.camera])
  // 撤销之后修改mask
  useEffect(() => {
    if (
      boneStateHistory &&
      undoRedoState.state === "undo" &&
      isMouseOnBrush(mouseEmpowerment)
    ) {
      const maskRes = boneStateHistory.value?.mask ?? allHistoryData?.mask
      maskRes && setMask(maskRes)
    }
  }, [boneStateHistory?.value?.mask])
  // 撤销之后修Roi
  useEffect(() => {
    if (
      interestStateHistory &&
      undoRedoState.state === "undo" &&
      isMouseOnRoi(mouseEmpowerment)
    ) {
      const roiRes =
        interestStateHistory.value?.roiTools ?? allHistoryData?.roiTools

      roiRes &&
        setCurrentRoi((c) => ({
          ImageRoi: roiRes,
          EditState: "changed",
        }))
    }
  }, [interestStateHistory?.value?.roiTools])

  const [tileWindowLevel, setTileWindowLevel] = useAtom(ViewImageWindowAtom)

  const Imagewindow = useMemo(() => {
    const currentTileWindow = pipe(
      tileWindowLevel,
      D.get(tileId),
      O.getWithDefault({ min: 0, max: 300 }),
    )
    // console.log("1442", tileId, currentTileWindow)
    return currentTileWindow
  }, [tileWindowLevel])

  const [infoState, setInfoState] =
    useState<Partial<CornerInfo>>(initialSPECTInfo())
  const infoCollection = useMemo(() => getInfoPackage(infoState), [infoState])

  useEffect(() => {
    setInfoState((s) => ({ ...s, instance: "影像不用于诊断" }))
  }, [])
  useEffect(() => {
    const w = Imagewindow.max - Imagewindow.min
    const l = (Imagewindow.max + Imagewindow.min) * 0.5
    const windowWidth = `width:${w.toFixed(2)}`
    const windowLevel = `level:${l.toFixed(2)}`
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
      // console.log(s)
      setInfoState((s) => ({ ...s, modality, shape }))
    } else {
      setInfoState((s) => pipe(s, D.deleteKeys(["modality", "shape"])))
    }
  }, [image])

  useEffect(() => {
    if (!gl) {
      return
    }
    const t = DrawableTile.fromId(gl, tileId)
    if (!t || t.height === 0 || t.width === 0) {
      return
    }
    const draw = (gl: WebGL2RenderingContext) => {
      // if (!MPRU2SPECT || !MPRI2SPECT || !MPRI2CT || !MPRU2CT) {
      //   return
      // }
      if (
        !MPRI2 ||
        !imageTexture ||
        !imageTexture.texture ||
        !camera ||
        !colorMap ||
        !tAffine ||
        !windowColorize
      ) {
        return
      }

      if (getValue && move && tileEnableOptions.qa) {
        getValue.draw(
          t,
          camera,
          imageTexture.meta,
          imageTexture.texture,
          tAffine,
          "<f4",
          move,

          (f: (x: number) => number) => {
            // setQaCurrentPoint((s) => ({ ...s, value: f(s.value) }))
            // setX((x) => f(x))
            // setInfoState((s) => ({ ...s, value: f(s.value || 0) }))
          },
        )
      }

      const drawable = MPRI2
      drawable.draw(
        t,
        camera,
        imageTexture.meta,
        Imagewindow,
        imageTexture.texture,
        colorMap,
        tAffine,
        {
          contrast: windowColorize.contrast,
          brightness: windowColorize.brightness,
          opacity: windowColorize.opacity,
        },
        "<f4",
        // move,
      )
      if (
        maskTexture &&
        maskRegionDraw &&
        tileEnableOptions.showMask &&
        maskTexture.texture
      ) {
        const isOnBrush = isMouseOnBrush(mouseEmpowerment)
        const color = isOnBrush
          ? brushColor(mouseEmpowerment as MouseOnBrush)
          : vec4.fromValues(0.0, 0.0, 0.0, 1.0)
        const value = isOnBrush
          ? brushValue(mouseEmpowerment as MouseOnBrush)
          : -1
        maskRegionDraw.draw(
          t,
          camera,
          maskTexture.meta,
          maskTexture.texture,
          tAffine,
          // vec4.fromValues(0.0, 1.0, 0, 0.2),
          color,
          value,
          showBoneEdge,
          isOnBrush,
        )
      }

      if (
        tileEnableOptions.showFov &&
        fovDraw &&
        fov &&
        tileTransform &&
        LinesDraw
      ) {
        // const ps = fov
        //   .getPoints()
        //   .map((p) => vec2.transformMat3(vec2.create(), p, fov.modelMatix))
        //   .map(world2ToWorld3)
        // .map((p) =>
        //   vec3.transformMat4(
        //     vec3.create(),
        //     v2ToV3(p),
        //     tileTransform.clientWorld,
        //   ),
        // )

        // fovDraw.draw(
        //   t,
        //   camera,
        //   vec3ToFloat32(pointsToLinePoints(ps)),
        //   vec4.fromValues(0.0, 255.0, 0.0, 1.0),
        // )
        const ps = fov
          .getPoints()
          .map((p) => vec2.transformMat3(vec2.create(), p, fov.modelMatix))
        const width = deltaFromClientToWorld(t, camera)(3)
        const feather = deltaFromClientToWorld(t, camera)(1)
        const x = pointsToIndices(ps, width, feather)
        const points = x.points
        const indices = x.indices

        const vertices = vec2ToFloat32Array(points, world2ToWorld3)
        LinesDraw.draw(gl.TRIANGLES)(
          t,
          camera,
          vertices,
          indices,
          vec4.fromValues(0.0, 255.0, 0.0, 1.0),
        )
      }

      if (
        fovDraw &&
        LinesDraw &&
        tileTransform &&
        !isMouseOnBrush(mouseEmpowerment) &&
        tileEnableOptions.showRoi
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
                .with("moveAll", () => "moveAll")
                .otherwise(() => "move")
            })

            .otherwise(() => "shown") as EntityOperationMode

          const baseModels = model.baseModels(
            tileEnableOptions.composition ? "shown" : operationMode,
            deltaFromClientToWorld(t, camera),
          )
          const width = deltaFromClientToWorld(t, camera)(3)
          const feather = deltaFromClientToWorld(t, camera)(1)
          // console.log("models: ", baseModels)
          baseModels.forEach((m) => {
            let [points, indices, mode]: [vec2[], number[], number] = [
              [],
              [],
              gl.TRIANGLES,
            ]
            if (m.model.tag === "point" && !m.model.isEmpty && !m.isHiden) {
              const x = pointToIndices(
                m.model.position,
                m.model.xRadiusRange.end,
              )
              points = x.points
              indices = x.indices
              mode = gl.TRIANGLE_FAN
            } else {
              const ps = toGeometry2(m.model, model.modelMatrix, m.isHiden)
              // const pArray = vec2ToStripFloat32Array(points, world2ToWorld3)

              // 高亮当前操作的model

              const x = pointsToIndices(ps, width, feather)
              points = x.points
              indices = x.indices
            }
            const isHighlight =
              operationMode !== "shown" &&
              m.group?.includes(currZone) &&
              currZone !== "none"

            const vertices = vec2ToFloat32Array(points, world2ToWorld3)

            LinesDraw.draw(mode)(
              t,
              camera,
              vertices,
              indices,
              m.color
                ? m.color
                : isHighlight
                  ? vec4.fromValues(149, 222, 100, 1)
                  : color,
            )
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
    Imagewindow,
    colorMap,
    refreshConcern,
    fov,
    tileTransform,
    tileEnableOptions,
    fovDraw,
    tAffine,
    maskTexture,
    mouseEmpowerment,
    tools2,
    showBoneEdge,
    windowColorize,
    move,
  ])

  const cursor = useMemo(
    () =>
      match(mouseEmpowerment)
        // 感兴趣区移动
        .with("update", () => {
          return match(mouseOnHotzone)
            .with(
              P.when((s) => s.toLowerCase().includes("point")),
              () => {
                return getSvgStr(Scale)
              },
            )
            .with("none", () => "auto")
            .otherwise(() => getSvgStr(Move))
        })
        // 感兴趣区旋转
        .with("rotate", () => {
          return mouseOnHotzone.toLowerCase().includes("rotate")
            ? getSvgStr(Rotate)
            : "auto"
        })
        // 感兴趣区移动整体
        .with("moveAll", () => {
          return mouseOnHotzone === "moveAll" ? getSvgStr(Move) : "auto"
        })
        // 图像查看缩放
        .with("scale", () => getSvgStr(Scale))
        // 图像查看移动
        .with("move", () => getSvgStr(Move))
        // 骨骼区域笔刷图标
        .with(
          P.when((v) => isMouseOnBrush(v)),
          () => {
            const svgStr = `<svg width="${brushSize}" height="${brushSize}" fill="none" xmlns="http://www.w3.org/2000/svg" >
            <circle cx="${brushSize / 2}" cy="${brushSize / 2}" r="${
              brushSize / 2 - 1
            }" fill="black" fill-opacity="0.4" stroke="#DCDCDC" stroke-width="1.8" stroke-opacity="0.8"/>
            </svg>
            `
            const dataUrl = "data:image/svg+xml," + encodeURIComponent(svgStr)
            return `url(${dataUrl}) ${brushSize / 2} ${brushSize / 2}, default`
          },
        )
        .otherwise(() => "auto"),
    [mouseOnHotzone, mouseEmpowerment, brushSize],
  )

  // console.log("aaaa", Rotate)
  // useEffect(() => {
  //   console.log(move)
  // }, [move])

  return (
    <div
      data-tile-id={tileId}
      style={{
        position: "relative",
        height: "100%",
        cursor,
        zIndex: 15,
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
        setQaCurrentPoint((s) => ({ ...s, value: NaN }))
      }}
      onPointerMove={(move) => {
        if (!gl) {
          return
        }
        const t = DrawableTile.fromId(gl, tileId)
        if (!t || t.height === 0 || t.width === 0) {
          return
        }
        if (!camera) {
          return
        }

        // if (!fixedSize) {
        //   return
        // }
        if (tileTransform && !tileEnableOptions.composition) {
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
            .with("moveAll", () => "moveAll" as EntityOperationMode)
            .otherwise(() => "shown" as EntityOperationMode)
          const z = onE(
            tools2,
            mode,
            deltaFromClientToWorld(t, camera),
          )(p)?.hotZone(p, mode, deltaFromClientToWorld(t, camera))

          setMouseOnHotzone((s) => (z ? z : "none"))
        }

        if (!mouseOn) {
          setMouseOn(true)
        }

        setMove(vec2.fromValues(move.clientX, move.clientY))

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

        if (image && tileEnableOptions.qa) {
          const index = worldToImageCoord(
            vec2.fromValues(world[0], world[2]),
            image.meta,
          )
          const a = new Float32Array(image.buffer)
          const i = Math.round(index[1] * image.meta.shape[0] + index[0])
          const v = a[i] ? a[i] : NaN
          setQaCurrentPoint((p) => ({
            ...p,
            position: vec2.fromValues(
              parseFloat(world[0].toFixed(2)),
              parseFloat(world[2].toFixed(2)),
            ),
            value: v!,
          }))
          // console.log("aa", v, index, i, camera,a)
        }
      }}
    >
      {!tileEnableOptions.qa ? (
        InfosComponent({ infos: infoCollection.bottomLeft })
      ) : (
        <></>
      )}
      {/* {infosElement(infoCollection.bottomRight)} */}

      {/* <div
        style={{
          display: !tileEnableOptions.qa && mouseOn ? "block" : "none",
          userSelect: "none",
        }}
      >
        {infosElement(infoCollection.bottom)}
      </div> */}
    </div>
  )
}

const deltaFromClientToWorld =
  (tile: DrawableTile, camera: RadonCamera | SampleCamera) =>
  (deltaClient: number) => {
    // return (deltaClient * camera.size[1]) / tile.height
    const start = vec3.fromValues(0, 0, 0)
    const end = vec3.fromValues(1, 0, 0)

    const clientClip = mat4.invert(mat4.create(), tile.clipClientMatrix())
    const clientWorld = mat4.mul(
      mat4.create(),
      camera.clipWorld(tile),
      clientClip,
    )
    const startWorld = vec3.transformMat4(vec3.create(), start, clientWorld)
    const endWorld = vec3.transformMat4(vec3.create(), end, clientWorld)
    const deltaWorld = vec3.distance(endWorld, startWorld) * deltaClient
    // const deltaWorld = Math.abs(endWorld[0])*deltaClient
    return deltaWorld
  }

const deltaFromWolrdToClient =
  (tile: DrawableTile, camera: RadonCamera | SampleCamera) =>
  (deltaWorld: number) => {
    const start = vec3.fromValues(0, 0, 0)
    const end = vec3.fromValues(deltaWorld, 0, 0)

    const clientClip = mat4.invert(mat4.create(), tile.clipClientMatrix())
    const clientWorld = mat4.mul(
      mat4.create(),
      camera.clipWorld(tile),
      clientClip,
    )

    const worldClip = camera.worldClip(tile)
    const clipClient = tile.clipClientMatrix()

    const worldClient = mat4.mul(mat4.create(), clipClient, worldClip)

    const startClient = vec3.transformMat4(vec3.create(), start, worldClient)
    const endClient = vec3.transformMat4(vec3.create(), end, worldClient)

    const deltaClient = vec3.distance(startClient, endClient)
    return deltaClient
  }

const getSvgStr = (icon: string) => {
  const svgStr = icon
  const dataUrl = "data:image/svg+xml;base64," + btoa(svgStr)
  return `url(${dataUrl}) 8 8, default`
}
