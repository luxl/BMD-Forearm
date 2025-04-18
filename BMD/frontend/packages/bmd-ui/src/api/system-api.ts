import { ProtocolTypeEnum } from "@atoms/study/protocol-scan-atom"
import {
  CameraSettingParamsSchema,
  CameraSettingSingleParamsSchema,
  FunctionSchema,
  FunctionalSettingsSchema,
  SettingInfoSchema,
  SettingOtherSchema,
  SettingTemplateSchema
} from "@schema/system/system-schema"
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
    value: z.array(SettingTemplateSchema).nullable(),
  }),
  parameters: [{ name: "study-patient", type: "Body", schema: dBFilterSchema }],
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
      schema: SettingTemplateSchema,
    },
  ],
  response: z.any(),
})
// 修改模板
const putSettingTemplateEndpoint = makeEndpoint({
  method: "put",
  alias: "putSettingTemplate",
  path: "/api/System/setting/template",
  parameters: [
    { name: "putSettingTemplate", type: "Body", schema: SettingTemplateSchema },
  ],
  response: z.any(),
})
// 获取设置其他
const getSettingOtherEndpoint = makeEndpoint({
  method: "get",
  alias: "getSettingOther",
  path: "/api/System/setting/other",
  response: SettingOtherSchema,
})
// 修改设置其他
const putSettingOtherEndpoint = makeEndpoint({
  method: "put",
  alias: "putSettingOther",
  path: "/api/System/setting/other",
  parameters: [
    { name: "putSettingOther", type: "Body", schema: SettingOtherSchema },
  ],
  response: z.any(),
})

const checkPacsConnectionEndpoint = makeEndpoint({
  method: "post",
  alias: "checkPacsConnection",
  path: "/api/System/check/pacs/connection",
  parameters: [
    {
      name: "checkPacsConnection",
      type: "Body",
      schema: z.object({
        serverAETitle: z.string().nullable(),
        serverName: z.string().nullable(),
        port: z.number(),
        host: z.string().nullable(),
        clientAETitle: z.string().nullable(),
        clientName: z.string().nullable(),
      }),
    },
  ],
  response: z.any(),
})

// 获取qa
const functionalSettingsEndpoint = makeEndpoint({
  method: "get",
  alias: "getFunctionalSettings",
  path: "/api/System/setting/maintainance",
  response: FunctionalSettingsSchema,
})

// 修改qa
const putFunctionalSettingsEndpoint = makeEndpoint({
  method: "put",
  alias: "putFunctionalSettings",
  path: "/api/System/setting/maintainance",
  parameters: [
    {
      name: "putFunctionalSettings",
      type: "Body",
      schema: FunctionalSettingsSchema,
    },
  ],
  response: z.any(),
})

const getSettingInfoEndpoint = makeEndpoint({
  method: "get",
  alias: "getSettingInfo",
  path: "api/System/info",
  response: SettingInfoSchema,
})

const getLedParamsEndpoint = makeEndpoint({
  method: "get",
  alias: "getLedParams",
  path: "/api/Led/setting",
  response: z.number(),
})

const setLedLevelEndpoint = makeEndpoint({
  method: "post",
  alias: "setLedLevel",
  path: "/api/Led/set-level",
  parameters: [
    {
      name: "setLedLevel",
      type: "Body",
      schema: z.number(),
    },
  ],
  response: z.any(),
})

const turnOnLedEndpoint = makeEndpoint({
  method: "post",
  alias: "turnOnLed",
  path: "/api/Led/turn-on",
  response: z.any(),
})

const turnOffLedEndpoint = makeEndpoint({
  method: "post",
  alias: "turnOffLed",
  path: "/api/Led/turn-off",
  response: z.any(),
})

const getCameraPropertyEndpoint = makeEndpoint({
  method: "get",
  alias: "getCameraProperty",
  path: "/api/Camera/property",
  response: CameraSettingParamsSchema,
})

const setCameraPropertyEndpoint = makeEndpoint({
  method: "post",
  alias: "setCameraProperty",
  path: "/api/Camera/set-property/:property",
  parameters: [
    {
      name: "setCameraProperty",
      type: "Body",
      schema: CameraSettingSingleParamsSchema,
    },
  ],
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
  putSettingOtherEndpoint,
  getSettingOtherEndpoint,
  checkPacsConnectionEndpoint,
  functionalSettingsEndpoint,
  putFunctionalSettingsEndpoint,
  getSettingInfoEndpoint,
  getLedParamsEndpoint,
  setLedLevelEndpoint,
  turnOnLedEndpoint,
  turnOffLedEndpoint,
  getCameraPropertyEndpoint,
  setCameraPropertyEndpoint,

])

export const systemApiClient = new Zodios(SystemApi)
