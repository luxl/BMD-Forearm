import { O } from "@mobily/ts-belt"
import { PatientStudyItem } from "@schema/patient/patient-item-schema"
import { reportResultMap } from "@schema/report/report-schema"
import { StudyItem } from "@schema/study/study-item-schema"
import { atom } from "jotai"
import { RESET, atomWithReset } from "jotai/utils"


export const CurrentPatientInfoAtom = atomWithReset(
  O.makeNone<PatientStudyItem>(),
)

export const CurrentStudyInfoAtom = atomWithReset(O.makeNone<StudyItem>())
export const ReportResultAtom = atomWithReset(O.makeNone<Record<string, reportResultMap>[]>())

export const resetControlAtom = atom(null, (get, set) => {
  set(CurrentPatientInfoAtom, RESET)
  set(CurrentStudyInfoAtom, RESET)
})
