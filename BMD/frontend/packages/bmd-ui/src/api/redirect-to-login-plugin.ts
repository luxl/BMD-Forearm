import {ZodiosPlugin} from "@zodios/core";
// import {HttpStatusCode} from "axios";
import {match, P} from "ts-pattern";
import {AxiosError, AxiosResponse, isAxiosError} from "axios";

export function RedirectToLoginPlugin (): ZodiosPlugin  {
  return {
    name: "redirect to login page if auth failed",
    request: async (api, config) => {
      console.log("config ssss", config)
      return config
    },
    response: async (api, config, response) => {
      console.log("sdfsdf")
      return match(response.status)
        .with(P.number, () => {
          const redirUrl = response.data
          console.log("response data",redirUrl)
          return response
        })
        .otherwise(() => response)
    },
    error: async (api, config, error) => {
      const x = isAxiosError(error)
      if (x) {
        const y = error as AxiosError;
        console.log("sdf", y.request.responseURL)
        // location.replace(y.request.responseURL)
      }
      throw error
    }
  }
}