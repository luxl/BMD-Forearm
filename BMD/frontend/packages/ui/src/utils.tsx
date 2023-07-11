import { option, pipe, unit, Unit } from "@chongming/fp";
import { useEffect, useMemo } from "react";
import { FC, useState } from "react";
import { fromEvent, Observable, Subject, takeUntil } from "rxjs";

export const Empty: FC<{}> = () => <></>;

export function optionalElement<A>(
  x: option.Option<A>,
  f: (a: A) => JSX.Element
): JSX.Element {
  return option.unbuild(x, {
    Some: f,
    None: () => <></>,
  });
}

export interface Updator<T> {
  (u: (n: Updator<T>) => T): void;
}

export function mouseMoveAfterDown() {
  return pipe(fromEvent<MouseEvent>(window, "mousemove")).then(
    takeUntil(fromEvent(window, "mouseup"))
  ).done;
}
