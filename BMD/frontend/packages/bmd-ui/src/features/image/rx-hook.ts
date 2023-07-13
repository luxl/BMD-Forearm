import { tuple2 } from "@chongming/fp";
import { useCallback, useEffect, useState } from "react";
export function useWebGL2RenderingContext(
  init?: (gl: WebGL2RenderingContext) => void
) {
  const [gl, setGl] = useState<WebGL2RenderingContext | null>(null);
  const setCanvas = useCallback(
    (canvas: HTMLCanvasElement | null | undefined) => {
      const gl = canvas?.getContext("webgl2", {
        preserveDrawingBuffer: true,
        alpha: true,
        depth: true,
        stencil: true,
      });
      if (!gl) {
        console.error("failed to get webgl2 context");
        return;
      }
      if (init) {
        init(gl);
      }
      setGl(gl);
    },
    [setGl, init]
  );
  return tuple2(gl, setCanvas);
}

export function useDrawable<
  T extends {
    unsubscribe(): void;
  },
>(
  gl: WebGL2RenderingContext | null,
  f: (gl: WebGL2RenderingContext) => T
): T | null {
  const [state, setState] = useState<T | null>(null);
  useEffect(() => {
    if (!gl) {
      return () => {};
    }
    const d = f(gl);
    setState(d);
    return () => {
      d.unsubscribe();
    };
  }, [gl, f]);
  return state;
}
