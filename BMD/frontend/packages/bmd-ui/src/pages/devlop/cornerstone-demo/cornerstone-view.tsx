import { FC, useEffect, useRef, useState } from "react"
import { init as renderInit, RenderingEngine } from "@cornerstonejs/core"
import { IStackViewport, Point3 } from "@cornerstonejs/core/dist/cjs/types"
import {
  useBmdImageDataLoader,
  useBmdImageMetaLoader,
} from "@pages/devlop/cornerstone-demo/custom-meta-provider.ts"
import "./cornerstone.css"
import { ViewportType } from "@cornerstonejs/core/dist/cjs/enums"

import {
  addTool,
  BidirectionalTool,
  // init as toolInit,
  ToolGroupManager,
  ZoomTool,
} from "@cornerstonejs/tools"
import { MouseBindings } from "@cornerstonejs/tools/dist/cjs/enums"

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

    // console.log("render")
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

    addTool(ZoomTool)
    // addTool(BidirectionalTool)

    const toolGroupId = "myToolGroup"
    const toolGroup = ToolGroupManager.createToolGroup(toolGroupId)
    // toolGroup?.addTool(BidirectionalTool.toolName)
    toolGroup?.addTool(ZoomTool.toolName)
    //
    toolGroup?.addViewport(viewportId, renderingEngineId)
    // toolGroup?.setToolActive(ZoomTool.toolName, {
    //   bindings: [
    //     {
    //       mouseButton: MouseBindings.Primary, // Left Click
    //     },
    //   ],
    // })

    renderingEngine.getStackViewports()[0]?.setStack(["bmd://" + scanId])
    renderingEngine.render()
  }, [isInit, viewRef])

  return (
    <>
      <div className={"cornerstone-view"} ref={viewRef}></div>
    </>
  )
}
