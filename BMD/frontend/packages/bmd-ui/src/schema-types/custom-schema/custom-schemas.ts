import { z } from "zod"
import { DateTime } from "luxon"

export const luxonDate = z
  .custom(
    (data) => {
      try {
        const v = DateTime.fromISO(data as string)
        return true
      } catch (e) {
        return false
      }
    },
    { message: "failed parse data to luxon datetime" },
  )
  .transform((v) => {
    return DateTime.fromISO(v as string)
  })
