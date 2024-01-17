// enum MouseOnImage {
//   select = "select",
//   move = "move",
// }
// enum MouseOnBrush {
//   bone = "bone",
//   tissue = "tissue",
//   air = "air",
//   ohters = "others",
//   neutral = "neutral",
// }
// enum MouseOnRoi {
//   add = "add",
//   delete = "delete",
//   update = "update",
//   search = "search",
//   copy = "copy",

import { vec4 } from "gl-matrix"
import { P, match } from "ts-pattern"

// }
export type MouseOnImage = "pointer" | "move" | "scale" | "default" | "advanced"
export type MouseOnBrush =
  | "bone"
  | "boundry"
  | "tissue"
  | "air"
  | "others"
  | "neutral"
export type MouseOnRoi =
  | "add"
  | "delete"
  | "update"
  | "search"
  | "copy"
  | "rotate"

export type MouseEmpowerment =
  | MouseOnImage
  | MouseOnBrush
  | MouseOnRoi
  | "edge"
  | "exclude"
  | "moveAll"

export const mouseEmpowermentMap: Record<MouseEmpowerment, string> = {
  default: "default",
  pointer: "pointer",
  move: "move",
  bone: "骨骼",
  tissue: "组织",
  boundry: "骨骼边界",
  air: "空气",
  others: "异物",
  neutral: "中性样本",
  edge: "edge",
  add: "add",
  delete: "delete",
  update: "update",
  search: "search",
  copy: "copy",
  scale: "scale",
  rotate: "rotate",
  exclude: "exclude",
  moveAll: "moveAll",
  advanced: "advanced",
}

export const mouseEmpowermentOnBrushMap: Record<
  string,
  { type: MouseOnBrush; value: number }
> = {
  骨骼: { type: "bone", value: 1 },
  // 骨骼边界：{type:'boundry',value:100},
  组织: { type: "tissue", value: 2 },
  空气: { type: "air", value: 3 },
  异物: { type: "others", value: 4 },
  中性样本: { type: "neutral", value: 5 },
}

export const mouseEmpowermentOnRoiMap: Record<MouseOnRoi, string> = {
  add: "add",
  delete: "delete",
  update: "update",
  search: "search",
  copy: "copy",
  rotate: "rotate",
}

export const mouseEmpowermentOnImageMap: Record<MouseOnImage, string> = {
  move: "move",
  default: "default",
  pointer: "pointer",
  scale: "scale",
  advanced: "advanced",
}

export const brushValue = (type: MouseOnBrush) =>
  match(type)
    .with("bone", () => 1)
    .with("boundry", () => 100)
    .with("tissue", () => 2)
    .with("others", () => 3)
    .with("air", () => 4)
    .with("neutral", () => 5)
    .exhaustive()

export const brushColor = (type: MouseOnBrush) =>
  match(type)
    .with("bone", () => vec4.fromValues(0.0, 1.0, 0, 0.2))
    .with("boundry", () => vec4.fromValues(1.0, 0.0, 1.0, 0.2))
    .with("tissue", () => vec4.fromValues(1.0, 0.0, 0, 0.2))
    .with("others", () => vec4.fromValues(1.0, 1.0, 0, 0.2))
    .with("air", () => vec4.fromValues(0.0, 0.0, 1.0, 0.2))
    .with("neutral", () => vec4.fromValues(0.0, 1.0, 1.0, 0.2))
    .exhaustive()

export const isMouseOnBrush = (t: MouseEmpowerment) =>
  match(t)
    .with(
      P.union("bone", "boundry", "tissue", "others", "air", "neutral"),
      () => true,
    )
    .otherwise(() => false)

export const isMouseOnRoi = (t: MouseEmpowerment) =>
  match(t)
    .with(
      P.union(
        "add",
        "update",
        "delete",
        "search",
        "rotate",
        "exclude",
        "moveAll",
        "copy",
      ),
      () => true,
    )
    .otherwise(() => false)

export const isMouseOnView = (t: MouseEmpowerment) =>
  match(t)
    .with(P.union("move", "pointer", "scale", "default",'advanced'), () => true)
    .otherwise(() => false)
