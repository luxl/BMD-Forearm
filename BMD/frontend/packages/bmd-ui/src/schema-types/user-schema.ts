import { z } from "zod";


export const loginSchema = z.object({
  name: z.string(),
  pwd: z.string(),
  // rememberMe: z.boolean()
})
export const userInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
}).nullable()
export type UserInfo = z.infer<typeof userInfoSchema>