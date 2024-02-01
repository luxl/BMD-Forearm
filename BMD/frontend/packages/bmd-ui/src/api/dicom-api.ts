import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"


const uploadPacsEndpoint = makeEndpoint({
  method: "post",
  alias: "uploadPacs",
  path: "/api/Dicom/report/pacs/upload/:protocol_id",
  requestFormat: "binary",
  parameters: [
    {
      name: "uploadPacs",
      type: "Body",
      schema: z.any()
    }],
  response: z.any(),
})

const SystemApi = makeApi([
  uploadPacsEndpoint,
])

export const systemApiClient = new Zodios(SystemApi)