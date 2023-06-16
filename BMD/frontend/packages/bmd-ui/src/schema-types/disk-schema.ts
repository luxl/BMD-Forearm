import { z } from "zod";


export const diskInfoSchema = z.object({
  availableFreeSpace: z.number(),
  driveFormat: z.string().nullable(),
  driveType: z.string().nullable(),
  isReady: z.boolean(),
  name: z.string().nullable(),
  rootDirectory: z.string().nullable(),
  totalFreeSpace: z.number(),
  totalSize: z.number(),
  volumeLabel: z.string().nullable(),
})

export type DiskInfo = z.infer<typeof diskInfoSchema>