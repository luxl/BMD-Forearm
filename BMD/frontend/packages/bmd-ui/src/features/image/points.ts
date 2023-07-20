import { vec2, vec3 } from "gl-matrix"

export const v2ToV3 = (v2: vec2) => vec3.fromValues(v2[0], v2[1], 1)


export const pointsToLinePoints = (points: vec3[]) => {
  const result: vec3[] = []
  for (let i = 0; i < points.length - 1; i++) {
    result.push(points[i]!, points[i + 1]!)
  }
  result.push(points[points.length - 1]!, points[0]!)
  return result
}

export const pointsGroupToArrayDrawLine = (pointsGroup: vec3[][]) => {
  const vs = pointsGroup
    .map(pointsToLinePoints)
    .reduce((a, b) => a.concat(b), [])
  return vec3ToFloat32(vs)
}

export function vec3ToFloat32(v: vec3[]) {
  const result: number[] = []

  v.forEach((s) => {
    result.push(s[0])
    result.push(s[1])
    result.push(s[2])
  })

  const float32Result = new Float32Array(result)
  return float32Result
}
