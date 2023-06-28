import {ZodiosPlugin} from "@zodios/core";
// import {HttpStatusCode} from "axios";
import {match, P} from "ts-pattern";
import {AxiosError, AxiosResponse, isAxiosError} from "axios";

export function RedirectToLoginPlugin (redirectPath: string): ZodiosPlugin  {
  return {
    name: "redirect to login page if auth failed",
    error: async (api, config, error) => {
      const x = isAxiosError(error)
      if (x) {
        const y = error as AxiosError;
        if (y.response) {
          if (y.response.status === 401) {
            location.assign(redirectPath + "?auth-failed")
          }
        }
      }
      throw error
    }
  }
}