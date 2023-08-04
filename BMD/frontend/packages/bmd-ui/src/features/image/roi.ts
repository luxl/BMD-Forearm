import { mat4, vec3 } from "gl-matrix"
import { v2ToV3 } from "./points"
import { Drag } from "./interaction/drag"
import { ImageMeta, TileTransform } from "./base"

export const anyNeibor = (n: number) => {
  let x: vec3[] = []
  for (let i = 0; i < 2 * n; i++) {
    for (let j = 0; j < 2 * n; j++) {
      x.push(vec3.fromValues(i - n, 0, j - n))
    }
  }
  return x
}
export const editRoiRegion = ([d, t, m, s, v]: [
  Drag,
  TileTransform,
  ImageMeta,
  number,
  number,
]) => {
  const currentWorld = vec3.transformMat4(
    vec3.create(),
    v2ToV3(d.current),
    t.clientWorld,
  )
  const imageAffineInverse = mat4.invert(mat4.create(), m.affine)
  const imageClip = vec3.transformMat4(
    vec3.create(),
    currentWorld,
    imageAffineInverse,
  )

  const shape = m.shape
  const imageCoord = vec3.mul(
    vec3.create(),
    vec3.add(vec3.create(), imageClip, vec3.fromValues(0.5, 0.5, 0.5)),
    shape,
  )

  const modify = (m: Int16Array) => {
    let result = m.slice()
    anyNeibor(s).forEach((n) => {
      const coord = vec3
        .add(vec3.create(), imageCoord, n)
        .map(Math.round) as vec3
      const index = coord[0] + coord[2] * shape[0]
      result[index] = v
    })
    return result
  }

  return { modify, tag: d.tag }
}
