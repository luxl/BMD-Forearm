import { css } from "emotion"
import { tuple2 } from "@features/inkstone"
import { ReactNode, useCallback, useEffect } from "react"
import { FC, useState } from "react"

const LayeredCanvasClassName = css`
  flex: 1 0 0;
  border: 0;
  padding: 0;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  width: 100%;
  height: 100%;
  & > canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }
  label: layered-canvas;
`

export const useElementSizeObserver = () => {
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  })

  const [divRef, setDivRef] = useState<HTMLDivElement | null>(null)

  useEffect(() => {}, [divRef])
  const setRef = useCallback(
    (divRef: HTMLDivElement | null) => {
      if (!divRef) {
        return
      }
      const resize = new ResizeObserver((e) => {
        const rect = divRef.getBoundingClientRect()
        if (!rect) {
          return
        }
        setSize({
          width: rect.width,
          height: rect.height,
        })
      })
      if (divRef) resize.observe(divRef)
    },
    [setSize],
  )
  return tuple2(size, setRef)
}

export const LayeredCanvas: FC<{
  setCanvas?: (u: HTMLCanvasElement | null) => void
  children: ReactNode
}> = ({ children, setCanvas }) => {
  // const [tileAreaRef, { width, height }] = useElementSize();
  // const divRef = useRef<HTMLDivElement>(null);
  // const [size, setSize] = useState({ x: 0, y: 0 });
  // useEffect(() => {
  //   const resize = new ResizeObserver((e) => {
  //     setSize({
  //       x: divRef.current?.getBoundingClientRect().width!,
  //       y: divRef.current?.getBoundingClientRect().height!,
  //     });
  //     console.log(divRef.current?.getBoundingClientRect());
  //   });
  //   if (divRef.current) resize.observe(divRef.current);
  // }, []);

  const [size, setRef] = useElementSizeObserver()
  return (
    <div className={LayeredCanvasClassName} ref={setRef}>
      <canvas
        height={size.height}
        width={size.width}
        ref={setCanvas}
        style={{ background: "white" }}
      ></canvas>
      {children}
    </div>
  )
}
