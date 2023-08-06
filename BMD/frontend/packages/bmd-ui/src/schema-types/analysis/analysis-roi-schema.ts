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
  Data: z.array(z.number()),
})

const _RoiBase = z.object({
  roiId: z.string().uuid(),
})

export const BaseRoiSchema = z
  .object({
    Kind: RoiKindSchema.extract(["base-roi"]),
  })
  .extend(_RoiBase.shape)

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

export const ImageRoiSchema = BaseRoiSchema.or(LeftFemurRoiSchema).or(
  AtypicalFemurRoiSchema,
)

export type ImageRoi = z.infer<typeof ImageRoiSchema>

export const ImageMaskAndRoiSchema = z.object({
  ImageMask: ImageMaskSchema,
  ImageRoi: ImageRoiSchema,
})

export type ImageMaskAndRoi = z.infer<typeof ImageMaskAndRoiSchema>
