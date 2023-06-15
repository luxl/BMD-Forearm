import { patientStudyApiClient } from "@api/patient-study-api";
import { PatientStudyFilter } from "@schema/management/filter-schema";
import { PatientStudyFilterResponse } from "@schema/management/patient-item.schema";
import { message } from "antd";
import { atom } from "jotai/vanilla";

export const RefreshAtom = atom(0)
export const IsFreshAtom = atom(false)
export const IsOnline = atom(true)

export function emptyFilter(): PatientStudyFilter {
  return { key_word: null, key_type: null, advanced_filter: null, current_page: 1, page_size: 10 }
}
export const PatientFilterAtom = atom<PatientStudyFilter>(
  emptyFilter()
)
export const PatientStudyAtom = atom(
  async (get) => {
    get(RefreshAtom)
    const filter = get(PatientFilterAtom)
    try {
      // await sleep(0.15)
      const result = await patientStudyApiClient.getPatientStudyListByFilter(filter)
      if (get(IsFreshAtom)) { message.success("刷新成功") }
      return result
    } catch (e: any) {
      const isOnline = get(IsOnline)
      if (!isOnline) {
        message.error("网络错误")
      } else {
        if (get(IsFreshAtom)) {
          message.error("刷新失败，错误信息： " + e.message)
          return { total_page: 1, list_items: [] }
        }
        message.error(e.message)
      }
      return { total_page: 1, list_items: [] }
    }
  }
)
export const CurrentPatientStudyAtom = atom<PatientStudyFilterResponse>({
  total_page: 1, list_items: []
})