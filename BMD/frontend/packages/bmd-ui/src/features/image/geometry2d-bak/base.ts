import { vec2 } from "gl-matrix"
import { Box, BoxCenterSize, BoxDiagonal, BoxLRTB, onBox } from "./box"
import { Line, onLine } from "./line"
import { Point, onPoint } from "./point"
import { P, match } from "ts-pattern"

export type GeneralZones = "move" | "scale" | "rotate" | "none"
export type BaseModel = Line | Point | Box

export const isOnModel = (model: BaseModel) => {
  return match(model)
    .with(P.instanceOf(Line), onLine)
    .with(P.instanceOf(Point), onPoint)
    .with(
      P.union(
        P.instanceOf(BoxCenterSize),
        P.instanceOf(BoxDiagonal),
        P.instanceOf(BoxLRTB),
      ),
      onBox,
    )
    .exhaustive()
}
