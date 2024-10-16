import { ReactNode, useCallback, useEffect, useRef } from "react"
import { FC, useState } from "react"
import { useSize } from "ahooks"
import style from "@styles/features/inkstone/DrawableCanvas.module.scss"
import { tuple2 } from "./Functions"

export const DrawableCanvas: FC<{
  setCanvas?: (u: HTMLCanvasElement | null) => void
  children: ReactNode
}> = ({ children, setCanvas }) => {
  const ref = useRef(null)
  const size = useSize(ref)
  return (
    <div className={style.container} ref={ref}>
      <canvas
        height={size?.height}
        width={size?.width}
        ref={setCanvas}
      ></canvas>
      {children}
    </div>
  )
}

export function useWebGL2RenderingContext(
  init?: (gl: WebGL2RenderingContext) => void,
) {
  const [gl, setGl] = useState<WebGL2RenderingContext | null>(null)
  const setCanvas = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      const gl = canvas?.getContext("webgl2", {
        // preserveDrawingBuffer: true,
        alpha: true,
        depth: true,
        stencil: true,
      })
      if (!gl) {
        console.error("failed to get webgl2 context")
        return
      }
      if (init) {
        init(gl)
      }
      setGl(gl)
    },
    [setGl, init],
  )
  return tuple2(gl, setCanvas)
}
