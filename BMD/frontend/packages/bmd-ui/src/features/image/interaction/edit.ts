import {
  EMPTY,
  Observable,
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  scan,
  share,
  switchMap,
  takeWhile,
  tap,
  withLatestFrom,
} from "rxjs"
import { Entity2d, EntityName, EntityOperationMode } from "../tool/entity2d"
import { Drag, MouseTag } from "../geometry2d/drag"
import { mat3, vec2 } from "gl-matrix"
import { GeneralZones, farPoint } from "../geometry2d/base"
import { P, match } from "ts-pattern"
import { v4 as uuid } from "uuid"
import { Measureline } from "../tool/measureline"
import { Arrow } from "../tool/arrow"
import { Fov } from "../tool/fov"
import { BoxCenterSize, BoxDiagonal } from "../geometry2d/box"
import { Angle } from "../tool/angle"
import { CobeAngle } from "../tool/cobe-angle"
import { Roi } from "../tool/roi-rectangle"
import { TextInput, getRowsAndColumns } from "../tool/textInput"
import { Poly } from "../tool/poly"
import { TileEnableOptions, TileTransform } from "../base"
import { MouseEmpowerment } from "../empowerment/empowerment"

export type Tools2 = Record<string, Entity2d>
export const onE =
  (es: Tools2, mode: EntityOperationMode, fixedSize: (x: number) => number) =>
  (p: vec2) =>
    Object.keys(es)
      .map((i) => es[i]!)
      .filter((e) => e.isOn(p, mode, fixedSize))
      .sort((a, b) => b.index - a.index)[0]

// export const doEntities$ = (
//   es$: Observable<Tools2>,
//   drawName$: Observable<EntityName>,
//   singleDrag$: Observable<Drag>,
//   continuouseDrag$: Observable<Drag>,
// ) => {
//   const r$ = drawName$.pipe(
//     tap((x) => console.log("name", x)),
//     switchMap((e) =>
//       e === EntityName.none
//         ? EMPTY
//         : continuouseDrag$.pipe(
//             filter((d) => d.button === 0),

//             withLatestFrom(es$),
//             scan(
//               (
//                 acc: {
//                   operationOn: Entity2d | undefined
//                   hotZone: GeneralZones | string
//                   cancelOn: Entity2d | undefined
//                   last: Entity2d | undefined
//                   finished: boolean
//                   mouseOn: Entity2d | undefined
//                   tag: MouseTag
//                 },
//                 [d, es]: [Drag, Tools2],
//               ) => {
//                 const mouseOn =
//                   d.tag === "mousedown" ? onE(es)(d.origin) : acc.mouseOn

//                 return mouseOn &&
//                   (mouseOn.drawing === "complete" ||
//                     acc.operationOn?.drawing === "complete")
//                   ? editEntity(
//                       acc.operationOn,
//                       acc.hotZone,
//                       mouseOn,
//                       d,
//                       "general",
//                     )
//                   : drawEntity(e, acc.operationOn, d, acc.finished)
//               },
//               {
//                 operationOn: undefined,
//                 hotZone: "none",
//                 last: undefined,
//                 cancelOn: undefined,
//                 finished: false,
//                 mouseOn: undefined,
//                 tag: "mousedown",
//               },
//             ),
//             // takeWhile((x) => x.finished === true)
//           ),
//     ),
//   )

//   return r$
// }

export const editEntities$ = (
  es$: Observable<Tools2>,
  drawName$: Observable<EntityName>,
  singleDrag$: Observable<Drag>,
  continuouseDrag$: Observable<Drag>,
  mouseEmpowerment$: Observable<MouseEmpowerment>,
  enableOptions$: Observable<TileEnableOptions>,
  fixedSize$: Observable<(x: number) => number>,
) => {
  const r$ = drawName$.pipe(
    tap((x) => console.log("name", x)),
    switchMap((e) =>
      e === EntityName.none
        ? EMPTY
        : mouseEmpowerment$.pipe(
            withLatestFrom(enableOptions$, fixedSize$),
            switchMap(([m, e, f]) => {
              const mode: EntityOperationMode = e.composition
                ? "shown"
                : match(m)
                    .with("update", () => "move" as EntityOperationMode)
                    .with("rotate", () => "rotate" as EntityOperationMode)
                    .with("moveAll", () => "moveAll" as EntityOperationMode)
                    .otherwise(() => "shown" as EntityOperationMode)

              return !["move", "rotate", "update", "moveAll"].includes(m) ||
                !e.editRoi
                ? EMPTY
                : singleDrag$.pipe(
                    filter((d) => d.button === 0),
                    withLatestFrom(es$),
                    scan(
                      (
                        acc: {
                          operationOn: Entity2d | undefined
                          hotZone: GeneralZones | string
                          cancelOn: Entity2d | undefined
                          last: Entity2d | undefined
                          finished: boolean
                          mouseOn: Entity2d | undefined
                          tag: MouseTag
                        },
                        [d, es]: [Drag, Tools2],
                      ) => {
                        // const f = (x: number) => x

                        // console.log(acc.hotZone)
                        const mouseOn =
                          d.tag === "mousedown"
                            ? onE(es, mode, f)(d.origin)
                            : acc.mouseOn

                        return mouseOn
                          ? editEntity(
                              acc.operationOn,
                              acc.hotZone,
                              mouseOn,
                              d,
                              mode,
                              f,
                            )
                          : {
                              ...acc,
                              operationOn: undefined,
                              hotZone: "zone",
                              mouseOn: undefined,
                            }
                      },
                      {
                        operationOn: undefined,
                        hotZone: "none",
                        last: undefined,
                        cancelOn: undefined,
                        finished: false,
                        mouseOn: undefined,
                        tag: "mousedown",
                      },
                    ),
                  )
            }),
          ),
    ),
  )

  return r$
}

const drawEntity = (
  name: EntityName,
  operationOn: Entity2d | undefined,
  drag: Drag,
  finished: boolean,
): {
  operationOn: Entity2d | undefined
  last: Entity2d | undefined
  hotZone: GeneralZones | string
  cancelOn: Entity2d | undefined
  finished: boolean
  mouseOn: Entity2d | undefined
  tag: MouseTag
} => {
  return match([drag.tag, operationOn === undefined, finished])
    .with(["mousedown", true, P.union(true, false)], () => {
      const entity = createEntity(name, drag.current)
      return {
        operationOn: entity,
        last: undefined,
        hotZone: "none",
        cancelOn: undefined,
        finished: entity.drawing === "complete",
        mouseOn: undefined,
        tag: drag.tag,
      }
    })
    .with([P.union("mousemove", "mouseup", "mouseleave"), true, false], () => ({
      operationOn: undefined,
      last: undefined,
      hotZone: "none",
      cancelOn: undefined,
      finished: false,
      mouseOn: undefined,
      tag: drag.tag,
    }))
    .with(["mousedown", false, false], () => {
      console.log("down")
      const entity = operationOn!.drawOnDown(drag)
      return {
        operationOn: entity,
        last: undefined,
        hotZone: "none",
        cancelOn: undefined,
        finished: entity.drawing === "complete",
        mouseOn: undefined,
        tag: drag.tag,
      }
    })
    .with(["mousemove", false, false], () => {
      const entity = operationOn!.drawOnMove(drag)
      return {
        operationOn: entity,
        last: undefined,
        hotZone: "none",
        cancelOn: undefined,
        finished: entity.drawing === "complete",
        mouseOn: undefined,
        tag: drag.tag,
      }
    })
    .with([P.union("mouseup", "mouseleave"), false, false], () => {
      console.log("up")
      const { entity, hitCancel } = operationOn!.drawOnUp(drag)

      return {
        operationOn: entity,
        last: undefined,
        hotZone: "none",
        cancelOn: hitCancel ? entity : undefined,
        finished: entity.drawing === "complete",
        mouseOn: undefined,
        tag: drag.tag,
      }
    })
    .otherwise(() => {
      return {
        operationOn: undefined,
        last: undefined,
        cancelOn: undefined,
        hotZone: "none",
        finished: false,
        mouseOn: undefined,
        tag: drag.tag,
      }
    })
}

const editEntity = (
  operationOn: Entity2d | undefined,
  hotZone: GeneralZones | string,
  mouseOn: Entity2d,
  drag: Drag,
  mode: EntityOperationMode,
  fixedSize: (x: number) => number,
): {
  operationOn: Entity2d | undefined
  last: Entity2d | undefined
  hotZone: GeneralZones | string
  cancelOn: Entity2d | undefined
  finished: boolean
  mouseOn: Entity2d | undefined
  tag: MouseTag
} => {
  return match([drag.tag, operationOn === undefined])
    .with(["mousedown", true], () => ({
      operationOn: mouseOn!.setOptions({ editing: true }),
      hotZone: mouseOn!.hotZone(drag.current, mode, fixedSize),
      last: undefined,
      cancelOn: undefined,
      finished: false,
      mouseOn,
      tag: drag.tag,
    }))
    .with(["mousedown", false], () => ({
      operationOn: mouseOn!.setOptions({ editing: true }),
      hotZone: mouseOn!.hotZone(drag.current, mode, fixedSize),
      last: operationOn?.setOptions({ editing: false }),
      cancelOn: undefined,
      finished: false,
      mouseOn,
      tag: drag.tag,
    }))
    .with(["mousemove", false], () => ({
      operationOn: operationOn?.editOnMove(hotZone, drag),
      hotZone,
      last: undefined,
      cancelOn: undefined,
      finished: false,
      mouseOn,
      tag: drag.tag,
    }))
    .with(["mouseup", false], () => ({
      operationOn: operationOn,
      hotZone,
      last: undefined,
      cancelOn: undefined,
      finished: false,
      mouseOn,
      tag: drag.tag,
    }))

    .otherwise(() => ({
      operationOn: undefined,
      hotZone,
      last: undefined,
      cancelOn: undefined,
      finished: false,
      mouseOn,
      tag: drag.tag,
    }))
}

const createEntity = (name: EntityName, current: vec2) => {
  const origin = { id: uuid(), index: 0, modelMatrix: mat3.create() }
  return match(name)
    .with(
      EntityName.measureline,
      () =>
        new Measureline(
          { name: EntityName.measureline, point1: current, point2: current },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
          0,
        ),
    )
    .with(
      EntityName.arrow,
      () =>
        new Arrow(
          { name: EntityName.arrow, point1: current, point2: current },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
          0,
        ),
    )
    .with(
      EntityName.fov,
      () =>
        new Fov(
          {
            name: EntityName.fov,
            box: new BoxDiagonal(current, current, mat3.create()),
          },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
          0,
        ),
    )
    .with(
      EntityName.roiRectangle,
      () =>
        new Roi(
          {
            name: EntityName.roiRectangle,
            box: new BoxDiagonal(current, current),
            radiansRange: { start: 0, end: Math.PI * 2 },
          },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
        ),
    )
    .with(
      EntityName.angle,
      () =>
        new Angle(
          {
            name: EntityName.angle,
            point1: current,
            point2: current,
            point3: farPoint,
          },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
          0,
        ),
    )
    .with(
      EntityName.cobeAngle,
      () =>
        new CobeAngle(
          {
            name: EntityName.cobeAngle,
            point1: current,
            point2: current,
            point3: farPoint,
            point4: farPoint,
          },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
          0,
        ),
    )
    .with(
      EntityName.text,
      () =>
        new TextInput(
          {
            name: EntityName.text,
            box: new BoxCenterSize(current, getRowsAndColumns("text").size),
            value: "text",
          },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
        ),
    )
    .with(
      EntityName.poly,
      () =>
        new Poly(
          { name: EntityName.poly, points: [current] },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
          0,
        ),
    )
    .otherwise(
      () =>
        new Measureline(
          { name: EntityName.measureline, point1: current, point2: current },
          origin.id,
          origin.index,
          origin.modelMatrix,
          true,
          true,
          0,
        ),
    )
}
