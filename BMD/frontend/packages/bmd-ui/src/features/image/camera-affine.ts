import { camera$, DrawTargetTile } from "@chongming/imagew"
import { mat4, ReadonlyVec3, vec2, vec3 } from "gl-matrix"
import { MouseEvent, PointerEvent, WheelEvent } from "react"
import { InitialDirection } from "@atoms/viewing/view-template-atoms"
import { match } from "ts-pattern"
import { ImageMeta, ImageOrder } from "./base"
import { Endo } from "@chongming/fp"
import { createDragByDown } from "./geometry2d/drag"

const radonCameraScale = 1.1
export const addCameraPositionSlice =
  (directionNormal: vec3) => (cameraMatrix: mat4) => (add: number) => {
    const a = directionNormal

    vec3.normalize(a, a)
    vec3.mul(a, a, vec3.fromValues(add, add, add))
    const result = mat4.create()
    mat4.fromTranslation(result, a)
    mat4.mul(result, result, cameraMatrix)
    return result
  }
export function initialRadonCamera(
  image: ImageMeta,
  r: mat4 = mat4.create(),
): camera$.RadonCamera {
  const cameraSize = vec2.create()
  const imageSize = vec3.create()

  mat4.getScaling(imageSize, image.affine)
  vec2.mul(
    cameraSize,
    vec2.fromValues(imageSize[0], imageSize[2]),
    vec2.fromValues(radonCameraScale, radonCameraScale),
  )
  const center = vec3.create()
  vec3.transformMat4(center, center, image.affine)
  const camera = mat4.create()
  mat4.multiply(camera, camera, r)

  mat4.targetTo(
    camera,
    // center,
    vec3.fromValues(center[0], center[1], center[2]),
    vec3.fromValues(center[0], center[1] - 10, center[2]),
    vec3.fromValues(0, 0, -1),
  )
  const radonCamera = new camera$.RadonCamera(camera, cameraSize)
  return radonCamera
}

type Index3 = 0 | 1 | 2

const cameraParametersFromOrder = (
  o: ImageOrder,
  direction: InitialDirection,
): {
  size: { scale: vec2; pixelSize: Index3 }
  camera: { target: vec3; up: vec3 }
} => {
  // console.log("60", o, direction)
  const size = match(direction)
    .with("X", () => ({
      scale: vec2.fromValues(2, 1),
      pixelSize: 0 as Index3,
    }))
    .with("Y", () => ({
      scale: vec2.fromValues(0, 2),
      pixelSize: 1 as Index3,
    }))
    .with("Z", () => ({
      scale: vec2.fromValues(0, 1),
      pixelSize: 2 as Index3,
    }))
    .otherwise(() => ({
      scale: vec2.fromValues(2, 1),
      pixelSize: 0 as Index3,
    }))
  const camera = match([o.modality, direction])
    .with(["spect", "X"], () => ({
      target: vec3.fromValues(1, 0, 0),
      up: vec3.fromValues(0, 1, 0),
    }))
    .with(["spect", "Y"], () => ({
      target: vec3.fromValues(0, 1, 0),
      up: vec3.fromValues(0, 0, -1),
    }))
    .with(["spect", "Z"], () => ({
      target: vec3.fromValues(0, 0, 1),
      up: vec3.fromValues(0, 1, 0),
    }))
    .with(["pet", "X"], () => ({
      target: vec3.fromValues(-1, 0, 0),
      up: vec3.fromValues(0, 0, 1),
    }))
    .with(["pet", "Y"], () => ({
      target: vec3.fromValues(0, 1, 0),
      up: vec3.fromValues(0, 0, 1),
    }))
    .with(["pet", "Z"], () => ({
      target: vec3.fromValues(0, 0, -1),
      up: vec3.fromValues(-1, 0, 0),
    }))
    .with(["ct", "X"], () => ({
      target: vec3.fromValues(-1, 0, 0),
      up: vec3.fromValues(0, 0, 1),
    }))
    .with(["ct", "Y"], () => ({
      // target: vec3.fromValues(0, 1, 0),
      // up: vec3.fromValues(0, 0, 1),
      target: vec3.fromValues(0, -1, 0),
      up: vec3.fromValues(0, 0, -1),
    }))
    .with(["ct", "Z"], () => ({
      target: vec3.fromValues(0, 0, -1),
      // target: vec3.fromValues(0, 0, 1),
      up: vec3.fromValues(-1, 0, 0),
    }))
    .with(["ct", "volume"], () => ({
      target: vec3.fromValues(-1, 0, 0),
      up: vec3.normalize(vec3.create(), vec3.fromValues(0, 0, 1)),
    }))
    .otherwise(() => ({
      target: vec3.fromValues(-1, 0, 0),
      up: vec3.fromValues(0, 0, 1),
    }))

  return { size, camera }
}

export function initialSampleCamera(
  cameraScale: vec2,
  defaultDirection: InitialDirection,
  thinckness: number,
  imageOrder: ImageOrder,
  tileAffine: mat4,
  pixelSize: vec3,
): camera$.SampleCamera {
  // const cameraScale = 1.2;
  const paras = cameraParametersFromOrder(imageOrder, defaultDirection)
  const cameraSize = vec2.create()
  const imageSize = vec3.create()
  mat4.getScaling(imageSize, tileAffine)
  vec2.mul(
    cameraSize,
    vec2.fromValues(
      imageSize[paras.size.scale[0]]!,
      imageSize[paras.size.scale[1]]!,
    ),
    cameraScale,
  )
  const center = vec3.create()
  vec3.transformMat4(center, center, tileAffine)
  const camera = mat4.create()
  // spect [0,0,1],[0,1,0]
  const target = vec3.add(vec3.create(), center, paras.camera.target)

  mat4.targetTo(camera, center, target, paras.camera.up)

  const sampleCamera = new camera$.SampleCamera(
    camera,
    cameraSize,
    pixelSize[paras.size.pixelSize] * thinckness,
  )

  return sampleCamera
}

export const deltaFromMouseEvent = (e: MouseEvent<HTMLDivElement>) => {
  return vec2.fromValues(e.movementX, e.movementY)
}
export const deltaFromWheelEvent = (e: WheelEvent<HTMLDivElement>) => {
  return vec2.fromValues(
    Math.abs(e.deltaX) / e.deltaX,
    Math.abs(e.deltaY) / e.deltaY,
  )
}
export const CameraScaleByDeltaAndOrigin = (
  c: camera$.RadonCamera,
  t: DrawTargetTile,
  delta: number,
  origin: vec2,
) => {
  const scaleDelta = 1 + (Math.abs(delta) > delta ? 0.01 : -0.01)
  const cameraCenter = vec3.create()
  mat4.getTranslation(cameraCenter, c.camera)
  const cameraCenterMat4 = mat4.create()
  mat4.fromTranslation(cameraCenterMat4, cameraCenter)
  const cameraCenterMat4Inverse = mat4.create()
  mat4.invert(cameraCenterMat4Inverse, cameraCenterMat4)

  const originSize = vec3.create()
  mat4.getScaling(originSize, c.camera)

  const originSizeMat4 = mat4.create()
  mat4.fromScaling(
    originSizeMat4,
    vec3.fromValues(originSize[0], originSize[1], 1),
  )
  const originSizeMat4Inverse = mat4.create()
  mat4.invert(originSizeMat4Inverse, originSizeMat4)

  const currentSize = vec3.create()
  vec3.mul(currentSize, originSize, vec3.fromValues(scaleDelta, scaleDelta, 1))
  const currentSizeMat4 = mat4.create()
  mat4.fromScaling(currentSizeMat4, currentSize)

  const rotation = mat4.create()
  mat4.mul(rotation, c.camera, originSizeMat4Inverse)
  mat4.mul(rotation, cameraCenterMat4Inverse, rotation)

  const mousePositionClient = vec3.fromValues(origin[0], origin[1], 0)

  const clientClip = mat4.create()
  mat4.invert(clientClip, t.clipClientMatrix())
  // todo:
  const clipPosition = vec3.create()
  vec3.transformMat4(clipPosition, mousePositionClient, clientClip)

  const relativePoint = vec3.create()
  const p = mat4.create()
  mat4.mul(p, c.view, c.clipWorld(t))

  vec3.transformMat4(relativePoint, clipPosition, p)

  const dx =
    (relativePoint[0] * currentSize[0] - relativePoint[0] * originSize[0]) /
    currentSize[0]
  const dy =
    (relativePoint[1] * currentSize[1] - relativePoint[1] * originSize[1]) /
    currentSize[1]

  const scaleA = mat4.create()
  mat4.fromScaling(scaleA, vec3.fromValues(scaleDelta, scaleDelta, 1))

  const transMat4 = mat4.create()
  mat4.fromTranslation(transMat4, vec3.fromValues(-dx, -dy, 0))

  const result = mat4.create()
  mat4.mul(result, transMat4, scaleA)

  const originCamera = mat4.clone(c.camera)
  const originCameraInverse = mat4.create()
  mat4.invert(originCameraInverse, originCamera)

  const operation = mat4.create()
  mat4.mul(operation, result, originCameraInverse)
  mat4.mul(operation, originCamera, operation)

  const newCamera = mat4.create()
  mat4.mul(newCamera, operation, c.camera)

  return c.updateCameraMatrix(newCamera) as camera$.RadonCamera
}

export const CameraTranslateOnPointerDown =
  (
    t: DrawTargetTile,
    e: PointerEvent<HTMLDivElement>,
    camera: camera$.RadonCamera,
  ) =>
    (foo: (u: Endo<camera$.RadonCamera>) => void) => {
      const clientClip = mat4.create()
      mat4.invert(clientClip, t.clipClientMatrix())

      const clientWorld = mat4.create()
      mat4.mul(clientWorld, camera.clipWorld(t), clientClip)

      const downClient = vec2.fromValues(e.clientX, e.clientY)
      const downWorld = vec3.create()
      vec3.transformMat4(
        downWorld,
        vec3.fromValues(downClient[0], downClient[1], 0.0),
        clientWorld,
      )

      const s = createDragByDown(downClient).subscribe({
        next: (move) => {
          const moveClient = move.current
          const moveWorld = vec3.create()
          vec3.transformMat4(
            moveWorld,
            vec3.fromValues(moveClient[0], moveClient[1], 0.0),
            clientWorld,
          )

          const deltaWorld = vec3.create()
          vec3.sub(deltaWorld, moveWorld, downWorld)

          const deltaClient = vec2.create()
          vec2.mul(deltaClient, move.last, vec2.fromValues(-1, -1))
          vec2.add(deltaClient, deltaClient, move.current)

          const newCameraMatrix = mat4.create()
          const cameraDeltaWorld = vec3.create()
          vec3.mul(cameraDeltaWorld, deltaWorld, vec3.fromValues(-1, -1, -1))
          mat4.fromTranslation(newCameraMatrix, cameraDeltaWorld)
          mat4.mul(newCameraMatrix, newCameraMatrix, camera.camera)

          foo(
            (u) =>
              camera.updateCameraMatrix(newCameraMatrix) as camera$.RadonCamera,
          )
          return
        },
        error: (e) => {
          console.error(e)
        },
      })
    }

const rotateX = { axis: [1, 0, 0] }

export const CameraRotationOnPointerDown =
  (
    t: DrawTargetTile,
    e: PointerEvent<HTMLDivElement>,
    camera: camera$.RadonCamera,
    rotationPoint: vec3,
    rotationAxis: ReadonlyVec3 = [0, 1, 0],
  ) =>
    (foo: (u: Endo<camera$.RadonCamera>) => void) => {
      const clientClip = mat4.create()
      mat4.invert(clientClip, t.clipClientMatrix())

      const clientWorld = mat4.create()
      mat4.mul(clientWorld, camera.clipWorld(t), clientClip)

      const downClient = vec2.fromValues(e.clientX, e.clientY)
      const downWorld = vec3.create()
      vec3.transformMat4(
        downWorld,
        vec3.fromValues(downClient[0], downClient[1], 0.0),
        clientWorld,
      )

      const s = createDragByDown(downClient).subscribe({
        next: (move) => {
          // const currentClient = move.current;
          const currentClient = downClient
          const currentWorld = vec3.create()
          vec3.transformMat4(
            currentWorld,
            vec3.fromValues(currentClient[0], currentClient[1], 0.0),
            clientWorld,
          )

          const lastClient = move.last
          const lastWorld = vec3.create()
          vec3.transformMat4(
            lastWorld,
            vec3.fromValues(lastClient[0], lastClient[1], 0.0),
            clientWorld,
          )

          const deltaWorld = vec3.create()
          vec3.sub(deltaWorld, currentWorld, downWorld)

          const currentBeam = vec3.clone(currentWorld)
          vec3.sub(currentBeam, currentBeam, rotationPoint)

          const currentAngle =
            Math.atan2(-currentBeam[2], -currentBeam[0]) + Math.PI

          const lastBeam = vec3.clone(lastWorld)
          vec3.sub(lastBeam, lastBeam, rotationPoint)

          const lastAngle = Math.atan2(-lastBeam[2], -lastBeam[0]) + Math.PI

          // const angle = vec3.angle(currentBeam, lastBeam);
          const angle = lastAngle - currentAngle

          const rotation = mat4.fromRotation(mat4.create(), angle, rotationAxis)
          const translation = mat4.fromTranslation(
            mat4.create(),
            vec3.fromValues(
              -rotationPoint[0],
              -rotationPoint[1],
              -rotationPoint[2],
            ),
          )

          const transInverse = mat4.invert(mat4.create(), translation)
          const affine = mat4.create()
          mat4.multiply(affine, transInverse, rotation)
          mat4.multiply(affine, affine, translation)
          mat4.multiply(affine, affine, camera.camera)

          foo((u) => camera.updateCameraMatrix(affine) as camera$.RadonCamera)
          return
        },
        error: (e) => {
          console.error(e)
        },
      })
    }

export const CameraScaleOnPointerDown =
  (t: DrawTargetTile, origin: vec2) =>
    (foo: (u: Endo<camera$.RadonCamera>) => void) => {
      const s = createDragByDown(origin).subscribe({
        next(d) {
          const delta = d.current[0] - d.last[0]
          foo((u) => CameraScaleByDeltaAndOrigin(u, t, delta, origin))
        },
        error(e) {
          console.error(e)
        },
      })
    }
