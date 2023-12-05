import { SampleCamera } from "@chongming/imagew/dist/camera"
import { vec2, vec3 } from "gl-matrix"

export type CameraState = SampleCamera

export function getCameraDirection(camera: SampleCamera) {
  const cameraMatrix = camera.camera
  const o1 = vec3.transformMat4(
    vec3.create(),
    vec3.fromValues(0, 0, 1),
    cameraMatrix,
  )
  const o = vec3.transformMat4(
    vec3.create(),
    vec3.fromValues(0, 0, 0),
    cameraMatrix,
  )
  const nolmal = vec3.sub(vec3.create(), o1, o)

  const XDriction = vec3.fromValues(1, 0, 0)
  const YDriction = vec3.fromValues(0, 1, 0)
  const ZDriction = vec3.fromValues(0, 0, 1)

  const cosX = Math.abs(
    vec3.dot(nolmal, XDriction) / vec3.length(nolmal) / vec3.length(XDriction),
  )
  const cosY = Math.abs(
    vec3.dot(nolmal, YDriction) / vec3.length(nolmal) / vec3.length(YDriction),
  )
  const cosZ = Math.abs(
    vec3.dot(nolmal, ZDriction) / vec3.length(nolmal) / vec3.length(ZDriction),
  )

  if (Math.abs(cosX - 1) < 0.01) {
    return "X"
  } else if (Math.abs(cosY - 1) < 0.01) {
    return "Y"
  } else if (Math.abs(cosZ - 1) < 0.01) {
    return "Z"
  } else {
    return "other"
  }
}

// function segmentsIntersect(A1: vec2, A2: vec2, B1: vec2, B2: vec2): boolean {
//   const directionA = vec2.sub(vec2.create(), A2, A1)
//   const directionB = vec2.sub(vec2.create(), B2, B1)

//   const crossProductA = vec2.cross(
//     vec3.create(),
//     directionB,
//     vec2.sub(vec2.create(), A1, B1),
//   )
//   const crossProductB = vec2.cross(
//     vec3.create(),
//     directionA,
//     vec2.sub(vec2.create(), A1, B1),
//   )

//   if (crossProductA * crossProductB >= 0) {
//     return false
//   }

//   const crossProductC = vec2.cross(
//     vec2.create(),
//     directionA,
//     vec2.sub(vec2.create(), B1, A1),
//   )
//   const crossProductD = vec2.cross(
//     vec2.create(),
//     directionA,
//     vec2.sub(vec2.create(), B2, A1),
//   )

//   return crossProductC * crossProductD < 0
// }

export const move = (d: vec2) => (p: vec2) => vec2.add(vec2.create(), p, d)

export const xFollow = (current: vec2) => (p: vec2) =>
  vec2.fromValues(current[0], p[1])
export const yFollow = (current: vec2) => (p: vec2) =>
  vec2.fromValues(p[0], current[1])
export const follow = (current: vec2) => (p: vec2) => current
export const inRange = (range: [number, number]) => (n: number) =>
  Math.max(range[0], Math.min(range[1], n))
