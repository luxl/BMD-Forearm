import { D, O } from "@mobily/ts-belt"
import { AnalysisResult, ScanType } from "@schema/analysis/analysis-result-schema"
import { FollowUpComparisonHistoryType } from "@schema/analysis/analysis-state-schema"
import { PatientStudyItem } from "@schema/patient/patient-item-schema"
import { StudyItem } from "@schema/study/study-item-schema"
import { ReportTemplate } from "@schema/system/system-schema"
import { atom } from "jotai"
import { RESET, atomWithReset } from "jotai/utils"
import { z } from "zod"


export const CurrentPatientInfoAtom = atomWithReset(
  O.makeNone<PatientStudyItem>(),
)

export const CurrentStudyInfoAtom = atomWithReset(O.makeNone<StudyItem>())
export const ReportResultAtom = atomWithReset<Record<string, { scanId: string, scanType: ScanType, result: AnalysisResult }>>({})
export const ReportTemplateAtom = atomWithReset<ReportTemplate>(D.makeEmpty())


export const resetControlAtom = atom(null, (get, set) => {
  set(CurrentPatientInfoAtom, RESET)
  set(CurrentStudyInfoAtom, RESET)
  set(ReportResultAtom, RESET)
  set(ReportTemplateAtom, RESET)
})

export const FullReportTemplateSchema = z.enum(["FullBody", "Sarcopenia", "VisceralFat", "FullCheck", "FullScanResult"])

export type FullReportTemplate = z.infer<typeof FullReportTemplateSchema>

export const FullReportTemplateAtom = atomWithReset<FullReportTemplate>("FullBody")

export const FullBodyHistoryListAtom =
  atom<FollowUpComparisonHistoryType | null>(null)
