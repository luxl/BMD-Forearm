import { Zodios, makeApi, makeEndpoint } from "@zodios/core"
import { z } from "zod"



const dicomApi = makeApi([
])

export const dicomApiClient = new Zodios(dicomApi)