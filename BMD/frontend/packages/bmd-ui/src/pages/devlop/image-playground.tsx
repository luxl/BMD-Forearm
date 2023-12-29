import { LayeredCanvas } from "@features/image/layered-canvas"
import { useWebGL2RenderingContext } from "@features/image/rx-hook"
import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Cloudy } from "./shader/cloudy"
import { pluckFirst, useObservable, useObservableState } from "observable-hooks"
import { EMPTY, Observable, fromEvent, map, switchMap } from "rxjs"
import { vec2 } from "gl-matrix"
import { FxaaDemo } from "./shader/fxaa"

const GLInit = (gl: WebGL2RenderingContext) => {
  gl.enable(gl.SCISSOR_TEST)
  gl.enable(gl.BLEND)
  // gl.enable(gl.RASTERIZER_DISCARD)
  // gl.enable(gl.SAMPLES);
  // gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  // gl.enable(gl.SAMPLE_COVERAGE);
  // gl.sampleCoverage(0.5, false);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
}

export const ImagePlayground: FC<{}> = ({}) => {
  const [gl, setCanvas] = useWebGL2RenderingContext(GLInit)
  const ref = useRef<HTMLDivElement>(null)
  const cloudyDraw = useMemo(() => (gl ? new Cloudy(gl) : null), [gl])
  // const fxaaDraw = useMemo(() => (gl ? new FxaaDemo(gl) : null), [gl])
  const mouseMove$ = useObservable(
    (input$) =>
      input$.pipe(
        pluckFirst,
        switchMap((el) =>
          el.current
            ? (fromEvent(
                el.current as HTMLDivElement,
                "mousemove",
              ) as Observable<MouseEvent>)
            : EMPTY,
        ),
      ),
    [ref],
  )

  const move = useObservableState(mouseMove$)
  const [time, setTime] = useState(0)
  const [isOn, setIsOn] = useState(false)
  useEffect(() => {
    console.log(move?.clientX)
  }, [move])
  const clear = useCallback(() => {
    if (!gl) return
    const t = (gl.canvas as HTMLCanvasElement).getBoundingClientRect()
    if (!t) return
    gl.viewport(0, 0, t.width, t.height)
    gl.scissor(0, 0, t.width, t.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  }, [gl])

  useEffect(() => {
    let f: number | null = null
    const loop = () => {
      clear()
      setTime((t) => t + 0.016)
      const a = move
        ? vec2.fromValues(move.clientX, move.clientY)
        : vec2.fromValues(100, 100)

      cloudyDraw?.draw(a, time)
      // fxaaDraw?.draw(a, time)

      f = requestAnimationFrame(loop)
    }
    // f = requestAnimationFrame(loop)
    if (isOn) {
      f = requestAnimationFrame(loop)
    }

    return () => {
      if (f) {
        cancelAnimationFrame(f)
      }
    }
  }, [cloudyDraw, gl, move, time, isOn])

  return (
    <LayeredCanvas setCanvas={setCanvas}>
      <div
        ref={ref}
        onClick={(e) => {
          console.log("eeee")
        }}
        onMouseOver={(e) => {
          setIsOn(true)
        }}
        onMouseLeave={(e) => {
          setIsOn(false)
        }}
        style={{
          zIndex: 1,
          height: "100%",
          width: "100%",
        }}
      ></div>
    </LayeredCanvas>
  )
}
