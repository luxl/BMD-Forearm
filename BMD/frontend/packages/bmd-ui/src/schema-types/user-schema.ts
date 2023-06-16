import { z } from "zod";


export const loginSchema = z.object({
  name: z.string().uuid(),
  pwd: z.string(),
})
export const userInfoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
}).nullable()
export type UserInfo = z.infer<typeof userInfoSchema>