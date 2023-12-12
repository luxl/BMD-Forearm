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

export const points2ToLinePoints = (points: vec2[]) => {
  const result: vec2[] = []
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

// 两端点垂直，上为p，下为q，左侧边缘上为1，下为2，右侧边缘上为4，下为3，左侧羽化，上为5，下为6，右侧羽化，上为7，下为8
//      5  1  p  4  7
//      6  2  q  3  8
const twoToEight = (p: vec2, q: vec2, width: number, feather: number) => {
  const direction = vec2.sub(vec2.create(), q, p)
  const normal = vec2.normalize(
    vec2.create(),
    vec2.fromValues(direction[1], -direction[0]),
  )

  const f = (p: vec2, n: number) =>
    vec2.add(vec2.create(), p, vec2.scale(vec2.create(), normal, n))

  const ws = [
    f(p, -0.5 * width),
    f(q, -0.5 * width),
    f(q, 0.5 * width),
    f(p, 0.5 * width),
  ]
  const fs = [
    f(f(p, -0.5 * width), -0.5 * feather),
    f(f(q, -0.5 * width), -0.5 * feather),
    f(f(q, 0.5 * width), 0.5 * feather),
    f(f(p, 0.5 * width), 0.5 * feather),
  ]

  // return [...ws, ...fs]
  return ws
}

export const pointsToLine = (points: vec2[]): [vec2, vec2][] => {
  return points.length === 2
    ? [[points[0]!, points[1]!]]
    : points.map((v, i) =>
        i < points.length - 1
          ? [v, points[i + 1]!]
          : [points[points.length - 1]!, points[0]!],
      )
}

export const pointsToIndices = (
  points: vec2[],
  width: number,
  feather: number,
) => {
  const lines = pointsToLine(points)
  const eights = lines.map((v, i) => twoToEight(v[0], v[1], width, feather))

  const points2 = eights.flat()
  const indices = eights
    .map((v, i) =>
      // [0, 1, 2, 2, 3, 0, 0, 4, 1, 4, 5, 1, 3, 2, 6, 6, 2, 7].map(
      //   (x) => x + i * 8,
      // ),
      // [0, 2, 1, 0, 2, 3].map((x) => x + i * 4),
      [0, 1, 3, 3, 2, 1].map((x) => x + i * 4),
    )
    .flat()
  // console.log("98", points, lines, eights, indices)
  return { points2, indices }
}
