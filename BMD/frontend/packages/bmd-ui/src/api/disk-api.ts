import { makeApi, makeEndpoint, Zodios } from "@zodios/core";
import { dBFilter, dBFilterSchema } from "./db-filter";
import { z } from "zod";
import { StudyResponseSchema } from "@schema/study/study-item-schema";
import { diskInfoSchema } from "@schema/disk-schema";


const diskInfoEndPoint = makeEndpoint({
  method: "get",
  alias: "getDiskInfo",
  path: "/api/local-storage/disk/info",
  response: diskInfoSchema,
})

const DiskApi = makeApi([
  diskInfoEndPoint,
])

export const diskApiClient = new Zodios(DiskApi)