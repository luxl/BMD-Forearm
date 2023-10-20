import { atom } from "jotai/vanilla"
import { RefreshAtom } from "./patient-atom"
import { PatientStudyFilter, PatientTablePaginationInfo } from "@schema/patient/filter-schema"
import { DateTime } from "luxon"

export function emptyFilter(): PatientStudyFilter {
  return {
    key_word: null,
    key_type: "name",
    advanced_filter: null,
    current_page: 1,
    page_size: 10,
    order: null
  }
}
export const PatientFilterAtom = atom<PatientStudyFilter>(
  emptyFilter()
)

export const RefreshImageManagementPageAtom = atom(
  get => get(RefreshAtom),
  (get, set) => {
    set(RefreshAtom, (prev) => prev + 1)
  }
)
export const PatientPaginationAtom = atom(
  (get) => {
    get(RefreshAtom)
    const filter = get(PatientFilterAtom)
    return {
      current_page: filter.current_page,
      page_size: filter.page_size,
    }
  },
  (get, set, info: PatientTablePaginationInfo) => {
    set(PatientFilterAtom, (prev) => ({ ...prev, current_page: info.current_page, page_size: info.page_size }))
  }
)