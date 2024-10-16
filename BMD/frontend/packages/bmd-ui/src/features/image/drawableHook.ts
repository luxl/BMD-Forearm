import { tuple2 } from "@features/inkstone"
import { useCallback, useState } from "react"
export function useWebGL2RenderingContext(
  init?: (gl: WebGL2RenderingContext) => void,
) {
  const [gl, setGl] = useState<WebGL2RenderingContext | null>(null)
  const setCanvas = useCallback(
    (canvas: HTMLCanvasElement | null | undefined) => {
      const gl = canvas?.getContext("webgl2", {
        preserveDrawingBuffer: true,
        alpha: true,
        depth: true,
        stencil: true,
        antialias: true,
      })
      if (!gl) {
        // console.error("failed to get webgl2 context")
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
