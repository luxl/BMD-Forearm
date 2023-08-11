import { z } from "zod"

export const RoiKindSchema = z.enum([
  "base-roi",
  "left-femur-roi",
  "atypical-femur-roi",
])

export const ImageMaskSchema = z.object({
  MaskId: z.string().uuid(),
  Width: z.number(),
  Height: z.number(),
  Data: z.array(z.number()).nullable(),
})
export type ImageMask = z.infer<typeof ImageMaskSchema>

const _RoiBase = z.object({
  RoiId: z.string().uuid(),
})

export const BaseRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["base-roi"]),
  })
  .extend(_RoiBase.shape)

export type BaseRoi = z.infer<typeof BaseRoiSchema>

export const LeftFemurRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["left-femur-roi"]),
  })
  .extend(_RoiBase.shape)

export const AtypicalFemurRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["atypical-femur-roi"]),
  })
  .extend(_RoiBase.shape)

export const ImageRoiSchema = z.discriminatedUnion("Kind", [
  BaseRoiSchema,
  LeftFemurRoiSchema,
  AtypicalFemurRoiSchema,
])

export type ImageRoi = z.infer<typeof ImageRoiSchema>
