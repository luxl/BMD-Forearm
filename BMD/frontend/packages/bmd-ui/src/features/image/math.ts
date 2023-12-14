// Given three collinear points p, q, r, the function checks if
// point q lies on line segment 'pr'

import { vec2 } from "gl-matrix"

export const onSegment = (p: vec2, q: vec2, r: vec2) => {
  return (
    q[0] <= Math.max(p[0], r[0]) &&
    q[0] >= Math.min(p[0], r[0]) &&
    q[1] <= Math.max(p[1], r[1]) &&
    q[1] >= Math.min(p[1], r[1])
  )
}

// To find orientation of ordered triplet (p, q, r).
// The function returns following values
// 0 --> p, q and r are collinear
// 1 --> Clockwise
// 2 --> Counterclockwise

export const orientation = (p: vec2, q: vec2, r: vec2) => {
  // See https://www.geeksforgeeks.org/orientation-3-ordered-points/
  // for details of below formula.

  const value = (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1])

  if (value == 0) {
    return 0
  } // collinear
  return value > 0 ? 1 : 2 // clock wise or counterclock wise
}

export const doIntersect = (p1: vec2, q1: vec2, p2: vec2, q2: vec2) => {
  const o1 = orientation(p1, q1, p2)
  const o2 = orientation(p1, q1, q2)
  const o3 = orientation(p2, q2, p1)
  const o4 = orientation(p2, q2, q1)
  // General case
  if (o1 != o2 && o3 != o4) {
    return true
  }

  // Special Cases
  // p1, q1 and p2 are collinear and p2 lies on segment p1q1
  if (o1 == 0 && onSegment(p1, p2, q1)) return true

  // p1, q1 and q2 are collinear and q2 lies on segment p1q1
  if (o2 == 0 && onSegment(p1, q2, q1)) return true

  // p2, q2 and p1 are collinear and p1 lies on segment p2q2
  if (o3 == 0 && onSegment(p2, p1, q2)) return true

  // p2, q2 and q1 are collinear and q1 lies on segment p2q2
  if (o4 == 0 && onSegment(p2, q1, q2)) return true

  return false // Doesn't fall in any of the above cases
}

export const lineIntersectLines = (
  source: [vec2, vec2],
  lines: [vec2, vec2][],
) => {}

export const isCollinear = (line1: [vec2, vec2], line2: [vec2, vec2]) => {}
export const isSameDirection = (line1: [vec2, vec2], line2: [vec2, vec2]) => {}

export const getX = (point1: vec2, point2: vec2) => (y: number) => {
  const dx = point2[0] - point1[0]
  const dy = point2[1] - point1[1]
  const x =
    dx === 0 || dy === 0
      ? point1[0]
      : point1[0] +
        (y - point1[1]) / ((point2[1] - point1[1]) / (point2[0] - point1[0]))
  return x
}

export const getY = (point1: vec2, point2: vec2) => (x: number) => {
  const dx = point2[0] - point1[0]
  const dy = point2[1] - point1[1]

  const y =
    dy === 0 || dx === 0
      ? point1[1]
      : point1[1] +
        (x - point1[0]) * ((point2[1] - point1[1]) / (point2[0] - point1[0]))
  return y
}
