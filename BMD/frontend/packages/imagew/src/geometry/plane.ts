import { mat4, vec2, vec3 } from "gl-matrix"

interface Lazy<A> {
  <I>(_: I): A
  (): A
}
const force = <A>(l: Lazy<A>): A => l()
export function fromSize(size: vec2) {
  const result = mat4.create()
  mat4.fromScaling(result, vec3.fromValues(size[0], size[1], 1.0))
  return result
}

export const vertices = force(() => {
  const r = 0.5
  return [
    vec2.fromValues(r, r),
    vec2.fromValues(-r, r),
    vec2.fromValues(-r, -r),
    vec2.fromValues(r, -r),
  ]
})

export const triangles: vec2[][] = [
  [vertices[0]!, vertices[1]!, vertices[3]!],
  [vertices[2]!, vertices[3]!, vertices[1]!],
]

export const triangleUVs: vec2[][] = [
  [
    vec2.fromValues(1.0, 1.0),
    vec2.fromValues(0.0, 1.0),
    vec2.fromValues(1.0, 0.0),
  ],
  [
    vec2.fromValues(0.0, 0.0),
    vec2.fromValues(1.0, 0.0),
    vec2.fromValues(0.0, 1.0),
  ],
]
