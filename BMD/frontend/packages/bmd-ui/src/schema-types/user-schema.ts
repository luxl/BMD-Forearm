import { z } from "zod";
import { luxonDate } from "./custom-schema";


export const loginSchema = z.object({
  userName: z.string(),
  password: z.string(),
  rememberMe: z.boolean()
})
export const registerSchema = z.object({
  userName: z.string(),
  password: z.string(),
})
export const userInfoSchema = z.object({
  pwdUpdatedAt: luxonDate,
  userRoles: z.array(z.enum(["Admin", "Member"]))
})

export type UserInfo = z.infer<typeof userInfoSchema>