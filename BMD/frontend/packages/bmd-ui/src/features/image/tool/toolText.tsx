// import { mat3, mat4, vec2, vec3 } from "gl-matrix"
// import { P, match } from "ts-pattern"
// import TextArea from "antd/es/input/TextArea"
// import { Tools2 } from "../interaction-bak/edit"
// import { Measureline } from "./measureline"
// import { EntityName } from "./entity2d"
// import { Roi } from "./roi-rectangle"
// import { boxPoints } from "../geometry2d/box"
// import { CobeAngle } from "./cobe-angle"
// import { Angle } from "./angle"
//
// const precisionNumber = 2
//
// const toText = (text: { content: string; position: vec2 }) => (
//   <div
//     key={text.content}
//     style={{
//       position: "absolute",
//       left: `${text.position[0]}px`,
//       top: `${text.position[1]}px`,
//       pointerEvents: "none",
//       color: "aquamarine",
//     }}
//   >
//     {text.content}
//   </div>
// )
// export const tools2Text = (
//   tools: Tools2,
//   clientWorld: (p: vec2) => vec3,
//   clientLayer: (p: vec2) => vec2
// ) => {
//   const baseToClient = (t: mat3) => (b: vec2) =>
//     vec2.transformMat3(vec2.create(), b, t)
//
//   return Object.keys(tools).map((k) => {
//     const model = tools[k]!
//     const bw = baseToClient(model.modelMatrix)
//     return match(model.base.name)
//       .with(EntityName.measureline, () => {
//         const m = model as Measureline
//
//         const p1 = bw(m.base.point1)
//         const p2 = bw(m.base.point2)
//         const center = bw(m.gravitPoint())
//         const length = vec3.distance(clientWorld(p1), clientWorld(p2))
//
//         return [
//           {
//             content: `${clientWorld(p1)[0].toFixed(
//               precisionNumber
//             )}, ${clientWorld(p1)[1].toFixed(precisionNumber)}, ${clientWorld(
//               p1
//             )[2].toFixed(precisionNumber)}}`,
//             position: clientLayer(p1),
//           },
//           {
//             content: `${clientWorld(p2)[0].toFixed(
//               precisionNumber
//             )}, ${clientWorld(p2)[1].toFixed(precisionNumber)},${clientWorld(
//               p2
//             )[2].toFixed(precisionNumber)}}`,
//             position: clientLayer(p2),
//           },
//           {
//             content: `length: ${length.toFixed(precisionNumber)}`,
//             position: clientLayer(center),
//           },
//         ].map(toText)
//       })
//       .with(EntityName.roiRectangle, () => {
//         const m = model as Roi
//         const center = bw(m.gravitPoint())
//         const [p0, p1, p2, p3] = boxPoints(m.base.box).map(bw) as [
//           vec2,
//           vec2,
//           vec2,
//           vec2
//         ]
//
//         const w = vec3.distance(clientWorld(p0), clientWorld(p1))
//         const l = vec3.distance(clientWorld(p1), clientWorld(p2))
//         return [
//           {
//             content: `center:${clientWorld(center)[0].toFixed(
//               precisionNumber
//             )},${clientWorld(center)[1].toFixed(precisionNumber)},${clientWorld(
//               center
//             )[2].toFixed(precisionNumber)}
//             \r\n size:${w.toFixed(2)}mm x ${l.toFixed(precisionNumber)}mm
//             \r\n area: ${(w * l).toFixed(2)}mm²
//             \r\n average value: ${(Math.random() * 15).toFixed(
//               precisionNumber
//             )}`,
//
//             position: clientLayer(center),
//           },
//           {
//             content: `${clientWorld(p1)[0].toFixed(
//               precisionNumber
//             )},${clientWorld(p1)[1].toFixed(precisionNumber)},${clientWorld(
//               p1
//             )[2].toFixed(precisionNumber)}}`,
//             position: clientLayer(p1),
//           },
//         ].map(toText)
//       })
//       .with(EntityName.cobeAngle, () => {
//         const m = model as CobeAngle
//         const line12 = vec2.sub(vec2.create(), m.base.point2, m.base.point1)
//         const line34 = vec2.sub(vec2.create(), m.base.point3, m.base.point4)
//         const angle = (vec2.angle(line12, line34) * 180) / Math.PI
//         const center = bw(m.gravitPoint())
//         return [
//           {
//             content: `center:${clientWorld(center)[0].toFixed(
//               precisionNumber
//             )},${clientWorld(center)[1].toFixed(precisionNumber)},${clientWorld(
//               center
//             )[2].toFixed(precisionNumber)}
//             \r\n angel:${angle}° `,
//
//             position: clientLayer(center),
//           },
//         ].map(toText)
//       })
//       .with(EntityName.angle, () => {
//         const m = model as Angle
//         const line12 = vec2.sub(vec2.create(), m.base.point2, m.base.point1)
//         const line23 = vec2.sub(vec2.create(), m.base.point2, m.base.point3)
//         const angle = (vec2.angle(line12, line23) * 180) / Math.PI
//         const center = bw(m.gravitPoint())
//         return [
//           {
//             content: `position:${clientWorld(center)[0].toFixed(
//               precisionNumber
//             )},${clientWorld(center)[1].toFixed(precisionNumber)},${clientWorld(
//               center
//             )[2].toFixed(precisionNumber)}
//             \r\n angel:${angle}° `,
//
//             position: clientLayer(center),
//           },
//         ].map(toText)
//       })
//       .with(EntityName.arrow, () => <></>)
//       .otherwise(() => <></>)
//   })
// }
