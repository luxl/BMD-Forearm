import { P } from "ts-pattern"
import { z } from "zod"

export const FlatFieldScanStateKindSchema = z.enum([
  "FlatFieldIdleState",
  "DarkFieldScanState",
  "DarkFieldScanDoneState",
  "LightFieldScanState",
  "FlatFieldFinishedState",
  "FlatFieldScanErrorState",
])

export const FlatFieldScanStateBaseSchema = z.object({
  ScanId: z.string().uuid(),
  Progress: z.number(),
})

export const FlatFieldIdleStateSchema = z.object({
  Kind: FlatFieldScanStateKindSchema.extract(["FlatFieldIdleState"]),
}).extend(FlatFieldScanStateBaseSchema.shape)

export const DarkFieldScanStateSchema = z.object({
  Kind: FlatFieldScanStateKindSchema.extract(["DarkFieldScanState"]),
  IsBusy: z.boolean().nullish(),
}).extend(FlatFieldScanStateBaseSchema.shape)

export const DarkFieldScanDoneStateSchema = z.object({
  Kind: FlatFieldScanStateKindSchema.extract(["DarkFieldScanDoneState"]),
}).extend(FlatFieldScanStateBaseSchema.shape)

export const LightFieldScanStateSchema = z.object({
  Kind: FlatFieldScanStateKindSchema.extract(["LightFieldScanState"]),
  IsBusy: z.boolean().nullish(),
}).extend(FlatFieldScanStateBaseSchema.shape)

export const FlatFieldFinishedStateSchema = z.object({
  Kind: FlatFieldScanStateKindSchema.extract(["FlatFieldFinishedState"]),
}).extend(FlatFieldScanStateBaseSchema.shape)

export const FlatFieldScanErrorStateSchema = z.object({
  Kind: FlatFieldScanStateKindSchema.extract(["FlatFieldScanErrorState"]),
  ErrorMessage: z.string()
}).extend(FlatFieldScanStateBaseSchema.shape)

export const FlatFieldScanStateSchema = z.discriminatedUnion("Kind", [
  FlatFieldIdleStateSchema,
  DarkFieldScanStateSchema,
  DarkFieldScanDoneStateSchema,
  LightFieldScanStateSchema,
  FlatFieldFinishedStateSchema,
  FlatFieldScanErrorStateSchema,
])

export type FlatFieldScanState = z.infer<typeof FlatFieldScanStateSchema>
