import { addStudyInspectRequestBodySchema } from "@schema/protocol/protocol-schema"
import {
  StudyResponseSchema,
  studyImagesSchema,
  studyItemSchema,
} from "@schema/study/study-item-schema"
import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"
import { dBFilterSchema } from "./db-filter"
import { RedirectToLoginPlugin } from "./redirect-to-login-plugin"

// 开始自动定位
const startAutoPosition = makeEndpoint({
  method: "post",
  alias: "startAutoPosition",
  path: "/api/scan/:scanId/auto-position/start",
  response: z.any(),
})

// 开始扫描
const startEndPoint = makeEndpoint({
  method: "post",
  alias: "scanFlowStart",
  path: "/api/scan/:scanId/start",
  response: z.any(),
})
// 暂停
const pauseEndPoint = makeEndpoint({
  method: "post",
  alias: "scanFlowPause",
  path: "/api/scan/:scanId/pause",
  response: z.any(),
})
// 继续
const resumeEndPoint = makeEndpoint({
  method: "post",
  alias: "scanFlowResume",
  path: "/api/scan/:scanId/resume",
  response: z.any(),
})
// 结束
const stopEndPoint = makeEndpoint({
  method: "post",
  alias: "scanFlowStop",
  path: "/api/scan/:scanId/stop",
  response: z.any(),
})

// 调整扫描起始位置
const adjustStartPosition = makeEndpoint({
  method: "post",
  alias: "adjustStartPosition",
  path: "/api/scan/:scanId/start-pos/delta",
  parameters: [
    {
      name: "delta",
      type: "Body",
      schema: z.object({
        deltaX: z.number(),
        deltaY: z.number(),
      }),
    },
  ],
  response: z.any(),
})

// 删除起始位置
const removeStartPosition = makeEndpoint({
  method: "delete",
  alias: "removeStartPosition",
  path: "/api/scan/:scanId/start-pos",
  response: z.any(),
})

const ScanFlowApi = makeApi([
  startAutoPosition,
  startEndPoint,
  pauseEndPoint,
  resumeEndPoint,
  stopEndPoint,
  adjustStartPosition,
  removeStartPosition,
])

export const scanFlowApiClient = new Zodios(ScanFlowApi)
scanFlowApiClient.use(RedirectToLoginPlugin("/login"))
