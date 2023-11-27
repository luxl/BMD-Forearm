import { FC, useEffect, useRef, useState } from "react"
import { init as renderInit, RenderingEngine } from "@cornerstonejs/core"
import { IStackViewport, Point3 } from "@cornerstonejs/core/dist/cjs/types"
import {
  useBmdImageDataLoader,
  useBmdImageMetaLoader,
} from "@pages/devlop/cornerstone-demo/custom-meta-provider.ts"
import "./cornerstone.css"
import { ViewportType } from "@cornerstonejs/core/dist/cjs/enums"

import { init as toolInit } from "@cornerstonejs/tools"

export const CornerstoneView: FC<{ scanId: string }> = ({ scanId }) => {
  const [isInit, setIsInit] = useState(false)
  const [viewPort, setViewPort] = useState<IStackViewport>()
  const viewRef = useRef<HTMLDivElement>(null)

  // init
  useEffect(() => {
    Promise.all([renderInit()])
      .then(() => {
        // toolInit()
        setIsInit(true)
      })
      .catch(() => setIsInit(false))
  }, [])

  useBmdImageMetaLoader()
  useBmdImageDataLoader()

  useEffect(() => {
    if (!viewRef.current || !isInit) {
      return
    }

    const renderingEngineId = "myRenderingEngine"
    const viewportId = "CT_AXIAL_STACK"
    const renderingEngine = new RenderingEngine(renderingEngineId)

    const viewportInput = {
      viewportId,
      element: viewRef.current,
      type: ViewportType.STACK,
      defaultOptions: {
        background: [0.2, 0, 0.2] as Point3,
      },
    }
    renderingEngine.setViewports([viewportInput])
    const viewport = renderingEngine.getViewport(
      viewportInput.viewportId,
    ) as IStackViewport

    renderingEngine
      .getStackViewports()[0]
      ?.setStack(["bmd://0d55f932-854c-4b2e-b70d-3d8f26648fac"])
    renderingEngine.render()
  }, [isInit, viewRef])

  return (
    <>
      <div className={"cornerstone-view"} ref={viewRef}></div>
    </>
  )
}
