import { luxonDate } from "@schema/custom-schema"
import { z } from "zod"

const ActivationStateEnum = z.enum([
  "Unactivated",
  "Activated",
  "Expired",
  "Blocked",
  "InvalidToken",
])

type ActivationState = z.infer<typeof ActivationStateEnum>

export const ActivationStateEnumMap: Record<ActivationState, string> = {
  Activated: "激活成功",
  Unactivated: "未激活",
  Expired: "已过期",
  Blocked: "已锁定（请勿修改系统时间并确保骨密度仪设备在线）",
  InvalidToken: "激活失败",
}

export const ActivationStatusSchema = z.object({
  subject: z.string().nullable(),
  serialNumber: z.string().nullable(),
  state: ActivationStateEnum,
  notBeforeTime: luxonDate.nullable(),
  expirationTime: luxonDate.nullable(),
  advanceFunctionalities: z.array(z.string()),
})

export type ActivationStatus = z.infer<typeof ActivationStatusSchema>

export const SerialNumberKindSchema = z.enum(["Success", "Error"])

export const SerialNumberOkSchema = z.object({
  kind: SerialNumberKindSchema.extract(["Success"]),
  value: z.string(),
})

export const SerialNumberFailSchema = z.object({
  kind: SerialNumberKindSchema.extract(["Error"]),
  err: z.string(),
})
export const ProductSerialNumberSchema = z.discriminatedUnion("kind", [
  SerialNumberOkSchema,
  SerialNumberFailSchema,
])

export type ProductSerialNumber = z.infer<typeof ProductSerialNumberSchema>
