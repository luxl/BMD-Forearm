import { ProtocolTypeEnum } from "@atoms/study/protocol-scan-atom"
import { FunctionSchema, SettingTemplateSchema } from "@schema/system/system-schema"
import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"
import { dBFilterSchema } from "./db-filter"

const getFunctionalEndpoint = makeEndpoint({
  method: "get",
  alias: "getFunctional",
  path: "/api/System/setting/functional",
  response: FunctionSchema,
})
const setFunctionalEndpoint = makeEndpoint({
  method: "put",
  alias: "setFunctional",
  path: "/api/System/setting/functional",
  parameters: [{ name: "addTemplate", type: "Body", schema: FunctionSchema }],
  response: z.any(),
})
// 删除自定义模板
const deleteProtocolTemplateEndpoint = makeEndpoint({
  method: "delete",
  alias: "deleteProtocolTemplate",
  path: "/api/Protocol/template/:id",
  response: z.any(),
})
// 获取自定义模板列表
const getSettingTemplateEndpoint = makeEndpoint({
  method: "post",
  alias: "getSettingTemplate",
  path: "/api/System/setting/template/filter",
  response: z.object({
    totalCount: z.number(),
    totalPage: z.number(),
    value: z.array(SettingTemplateSchema).nullable()
  }),
  parameters: [
    { name: "study-patient", type: "Body", schema: dBFilterSchema },
  ],
})
// 获取原始协议模板列表
const getAvailableScansEndpoint = makeEndpoint({
  method: "get",
  alias: "getAvailableScans",
  path: "/api/System/setting/template/available-scans",
  response: z.array(ProtocolTypeEnum),
})
// 添加模板
const postSettingTemplateEndpoint = makeEndpoint({
  method: "post",
  alias: "postSettingTemplate",
  path: "/api/System/setting/template",
  parameters: [
    {
      name: "postSettingTemplate",
      type: "Body",
      schema: SettingTemplateSchema
    }],
  response: z.any(),
})
// 修改模板
const putSettingTemplateEndpoint = makeEndpoint({
  method: "put",
  alias: "putSettingTemplate",
  path: "/api/System/setting/template",
  parameters: [{ name: "putSettingTemplate", type: "Body", schema: SettingTemplateSchema }],
  response: z.any(),
})

const SystemApi = makeApi([
  getFunctionalEndpoint,
  setFunctionalEndpoint,
  deleteProtocolTemplateEndpoint,
  getSettingTemplateEndpoint,
  postSettingTemplateEndpoint,
  putSettingTemplateEndpoint,
  getAvailableScansEndpoint,
])

export const systemApiClient = new Zodios(SystemApi)