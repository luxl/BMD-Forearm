import { mat4, vec2, vec3 } from "gl-matrix"

export const isInRange = (start: number, end: number) => (n: number) => {
  const [min, max] = start > end ? [end, start] : [start, end]
  return n >= min && n <= max
}

export function in2PI(radians: number) {
  const m = -Math.floor(radians / (Math.PI * 2))
  return radians + m * Math.PI * 2
}

export function updateClassMaker<T extends { constructor: Function }>(
  cons: (x: T) => T,
  source: T,
  update: Partial<T>,
) {
  return cons({ ...source, ...update })
}

export function updateClass<T extends { constructor: Function }>(
  cons: (x: T) => T,
) {
  return (source: T, update: Partial<T>) =>
    updateClassMaker(cons, source, update)
}
export function vec2ToStripFloat32Array(
  v: vec2[],
  toWorld3: (p: vec2) => vec3,
) {
  const result: number[] = []

  const vs: vec2[] = []
  v.forEach((x, i) => {
    if (i === v.length - 1) {
      vs.push(x)
      vs.push(v[0]!)
    } else {
      vs.push(x)
      vs.push(v[i + 1]!)
    }
  })
  vs.forEach((x) => {
    const s = toWorld3(x)
    result.push(s[0])
    result.push(s[1])
    result.push(s[2])
  })

  const float32Result = new Float32Array(result)
  return float32Result
}

export const vec2ToFloat32Array = (v: vec2[], toWorld3: (p: vec2) => vec3) => {
  const result: number[] = []

  v.forEach((x) => {
    const s = toWorld3(x)
    result.push(s[0])
    result.push(s[1])
    result.push(s[2])
  })
  const float32Result = new Float32Array(result)
  return float32Result
}

export const vec2ToFloat32ArrayClip = (
  v: vec2[],
  toWorld3: (p: vec2) => vec3,
  worldClip: mat4,
) => {
  const result: number[] = []

  v.forEach((x) => {
    const s = toWorld3(x)
    vec3.transformMat4(s, s, worldClip)
    console.log("s", s)
    result.push(s[0])
    result.push(s[1])
    result.push(s[2])
  })
  console.log("result: ", result)
  const float32Result = new Float32Array(result)
  return float32Result
}
