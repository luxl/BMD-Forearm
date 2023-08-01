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
// }
export type MouseOnImage = "pointer" | "move" | "default"
export type MouseOnBrush = "bone" | "tissue" | "air" | "others" | "neutral"
export type MouseOnRoi = "add" | "delete" | "update" | "search" | "copy"

export type MouseEmpowerment = MouseOnImage | MouseOnBrush | MouseOnRoi | "edge"

export const mouseEmpowermentMap: Record<MouseEmpowerment, string> = {
  default: "default",
  pointer: "pointer",
  move: "move",
  bone: "骨骼",
  tissue: "组织",
  air: "空气",
  others: "异物",
  neutral: "中性样本",
  edge: "edge",
  add: "add",
  delete: "delete",
  update: "update",
  search: "search",
  copy: "copy",
}

export const mouseEmpowermentOnBrushMap: Record<string, MouseOnBrush> = {
  骨骼: "bone",
  组织: "tissue",
  空气: "air",
  异物: "others",
  中性样本: "neutral",
}

export const mouseEmpowermentOnRoiMap: Record<MouseOnRoi, string> = {
  add: "add",
  delete: "delete",
  update: "update",
  search: "search",
  copy: "copy",
}

export const mouseEmpowermentOnImageMap: Record<MouseOnImage, string> = {
  move: "move",
  default: "default",
  pointer: "pointer",
}
