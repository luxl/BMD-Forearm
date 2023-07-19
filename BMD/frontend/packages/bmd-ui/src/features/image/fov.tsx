import { vec2, vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"

export class BoxCenterSize {
  constructor(
    public readonly center: vec2,
    public readonly size: vec2,
  ) {}
}

export class BoxLRTB {
  constructor(
    public readonly left: number,
    public readonly right: number,
    public readonly top: number,
    public readonly bottom: number,
  ) {}
}

export type Box = BoxCenterSize | BoxLRTB

export const boxCenterSizeToLRTB = (cs: BoxCenterSize): BoxLRTB => ({
  left: cs.center[0] - cs.size[0] * 0.5,
  right: cs.center[0] + cs.size[0] * 0.5,
  top: cs.center[1] - cs.size[1] * 0.5,
  bottom: cs.center[1] - cs.size[1] * 0.5,
})
export const boxLRTBToCenterSize = (lftb: BoxLRTB): BoxCenterSize => ({
  center: vec2.fromValues(
    (lftb.left + lftb.right) * 0.5,
    (lftb.top + lftb.bottom) * 0.5,
  ),
  size: vec2.fromValues(lftb.right - lftb.left, lftb.bottom - lftb.top),
})

export class Fov {
  constructor(
    public readonly box: Box,
    public readonly color: vec4,
  ) {}
  getPoints() {
    return match(this.box)
      .with(P.instanceOf(BoxCenterSize), (b) =>
        [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ]
          .map((x) => vec2.fromValues(x[0]!, x[1]!))
          .map((x) =>
            vec2.add(
              vec2.create(),
              b.center,
              vec2.mul(vec2.create(), b.size, x),
            ),
          ),
      )
      .with(P.instanceOf(BoxLRTB), (b) => [
        vec2.fromValues(b.left, b.top),
        vec2.fromValues(b.right, b.top),
        vec2.fromValues(b.right, b.bottom),
        vec2.fromValues(b.left, b.bottom),
      ])
      .exhaustive()
  }
}
