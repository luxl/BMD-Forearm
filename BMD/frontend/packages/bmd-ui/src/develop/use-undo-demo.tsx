import React from "react"
import { FC } from "react"
import useUndo from "use-undo"

export const UseUndoDemo: FC<{}> = () => {
  const fun = (b: number) => {
    let a = 0
    return () => {
      a = b
      console.log(a)
    }
  }

  const [
    countState,
    {
      set: setCount,
      reset: resetCount,
      undo: undoCount,
      redo: redoCount,
      canUndo,
      canRedo,
    },
  ] = useUndo({
    id: 1,
    add: fun(0),
  })
  const { present: presentCount } = countState

  presentCount.add()
  return (
    <div>
      <p>You clicked {presentCount.id} times</p>
      <button
        key="increment"
        onClick={() => {
          setCount({ id: presentCount.id + 1, add: fun(presentCount.id + 1) })
        }}
      >
        +
      </button>{" "}
      <button
        key="decrement"
        onClick={() => {
          setCount({ id: presentCount.id - 1, add: fun(presentCount.id - 1) })
        }}
      >
        -
      </button>{" "}
      <button key="undo" onClick={undoCount} disabled={!canUndo}>
        undo
      </button>{" "}
      <button key="redo" onClick={redoCount} disabled={!canRedo}>
        redo
      </button>
      <button key="reset" onClick={() => resetCount({ id: 0, add: fun(0) })}>
        reset to 0
      </button>
    </div>
  )
}
