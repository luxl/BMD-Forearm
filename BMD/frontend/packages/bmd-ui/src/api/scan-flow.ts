import { addStudyInspectRequestBodySchema } from "@schema/protocol/protocol-schema";
import { StudyResponseSchema, studyImagesSchema, studyItemSchema } from "@schema/study/study-item-schema";
import { Zodios, makeApi, makeEndpoint } from "@zodios/core";
import { z } from "zod";
import { dBFilterSchema } from "./db-filter";
import { RedirectToLoginPlugin } from "./redirect-to-login-plugin";

// 开始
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

const ScanFlowApi = makeApi([
  startEndPoint,
  pauseEndPoint,
  resumeEndPoint,
  stopEndPoint,
])

export const scanFlowApiClient = new Zodios(ScanFlowApi)
scanFlowApiClient.use(RedirectToLoginPlugin("/login"))