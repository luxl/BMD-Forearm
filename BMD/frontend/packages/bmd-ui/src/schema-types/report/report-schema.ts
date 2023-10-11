import { AnalysisResultSchema, ScanTypeSchema } from "@schema/analysis/analysis-result-schema";
import { z } from "zod";

export const reportResultSchema = z.object({
  scanId: z.string().uuid(),
  scanType: ScanTypeSchema,
  result: z.string()
})
export const reportResultMapSchema = z.object({
  scanId: z.string().uuid(),
  scanType: ScanTypeSchema,
  result: AnalysisResultSchema
})
export type reportResultMap = z.infer<typeof reportResultMapSchema>