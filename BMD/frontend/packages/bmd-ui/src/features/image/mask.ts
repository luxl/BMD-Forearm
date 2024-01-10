import { mat4, vec2, vec3 } from "gl-matrix"
import { v2ToV3 } from "./points"
import { ImageMeta, TileTransform } from "./base"
import { Drag } from "./geometry2d/drag"
import { isInRange } from "./geometry2d/utils"

export const anyNeibor = (n: number) => {
  let x: vec3[] = []
  for (let i = 0; i < 2 * n; i++) {
    for (let j = 0; j < 2 * n; j++) {
      x.push(vec3.fromValues(i - n, 0, j - n))
    }
  }
  return x
}

export const anyNeiborXZ = (x: number, y: number) => {
  let r: vec3[] = []
  for (let i = 0; i < 2 * x; i++) {
    for (let j = 0; j < 2 * y; j++) {
      r.push(vec3.fromValues(i - x, 0, j - y))
    }
  }
  return r
}

export const editMaskRegion = ([d, t, m, s, v, f]: [
  Drag,
  TileTransform,
  ImageMeta,
  number,
  number,
  (x: number) => number,
]) => {
  const shape = m.shape
  const pixelSize = m.pixelSize
  const px = m.affine[0] / m.shape[0]
  const py = m.affine[5] / m.shape[1]
  const pz = m.affine[10] / m.shape[2]
  const getImageSahpeCoord = (client: vec2) => {
    const currentWorld = vec3.transformMat4(
      vec3.create(),
      v2ToV3(client),
      t.clientWorld,
    )

    const imageAffineInverse = mat4.invert(mat4.create(), m.affine)
    const imageClip = vec3.transformMat4(
      vec3.create(),
      currentWorld,
      imageAffineInverse,
    )

    const imageShapeCoord = vec3.mul(
      vec3.create(),
      vec3.add(vec3.create(), imageClip, vec3.fromValues(0.5, 0.5, 0.5)),
      shape,
    )
    return imageShapeCoord
  }

  const currentImageShapeCoord = getImageSahpeCoord(d.current)
  const lastImageShapeCoord = getImageSahpeCoord(d.last)

  const distanceShapeCoord = vec3.distance(
    currentImageShapeCoord,
    lastImageShapeCoord,
  )

  const n = Math.floor(Math.abs(distanceShapeCoord / (f ? f(s) : s))) + 1

  const deltaShapeCoord = vec3.sub(
    vec3.create(),
    lastImageShapeCoord,
    currentImageShapeCoord,
  )
  const step = vec3.scale(vec3.create(), deltaShapeCoord, 1 / n)

  const points = Array(n)
    .fill(0)
    .map((value, index) =>
      vec3.add(
        vec3.create(),
        currentImageShapeCoord,
        vec3.scale(vec3.create(), step, index),
      ),
    )

  const modify = (m: Int16Array) => {
    let result = m.slice()
    anyNeiborXZ((f ? f(s) : s) / 2 / px, (f ? f(s) : s) / 2 / pz).forEach(
      (n) => {
        points.forEach((p) => {
          const coord = vec3.add(vec3.create(), p, n).map(Math.round) as vec3
          if (
            isInRange(0, shape[0])(coord[0]) &&
            isInRange(0, shape[1])(coord[1]) &&
            isInRange(0, shape[2])(coord[2])
          ) {
            const index = coord[0] + coord[2] * shape[0]
            result[index] = v
          }
        })
      },
    )
    return result
  }

  return { modify, tag: d.tag }
}
