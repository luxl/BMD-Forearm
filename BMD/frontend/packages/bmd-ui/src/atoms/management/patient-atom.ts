import { dBFilter, filterBulder } from "@api/db-filter";
import { patientApiClient } from "@api/patient-api";
import { PatientFilterResponse, PatientStudyItem } from "@schema/management/patient-item.schema";
import { message } from "antd";
import { atom } from "jotai/vanilla";

export const RefreshAtom = atom(0)
export const IsFreshAtom = atom(false)
export const IsOnline = atom(true)

export function emptyFilter(): dBFilter {
  console.log(filterBulder<PatientStudyItem>()
    .Done({
      PageSize: 10,
      PageIndex: 1
    }))
  return filterBulder<PatientStudyItem>()
    .Done({
      PageSize: 10,
      PageIndex: 1
    })
}
export const PatientFilterAtom = atom<dBFilter>(
  emptyFilter()
)
export const PatientAtom = atom(
  async (get) => {
    get(RefreshAtom)
    const filter = get(PatientFilterAtom)
    try {
      // await sleep(0.15)
      const result = await patientApiClient.getPatientListByFilter(filter)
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
export const CurrentPatientStudyAtom = atom<PatientFilterResponse>({
  total_page: 1, list_items: []
})