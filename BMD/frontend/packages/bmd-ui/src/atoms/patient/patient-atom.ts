import { dBFilter, filterBulder } from "@api/db-filter";
import { patientApiClient } from "@api/patient-api";
import { PatientStudyFilter } from "@schema/patient/filter-schema";
import { PatientFilterResponse, PatientStudyItem, SelectedPatientStudy } from "@schema/patient/patient-item-schema";
import { message } from "antd";
import { atom } from "jotai/vanilla";
import { PatientFilterAtom } from "./patient-filter-atoms";
import { DateTime } from "luxon";
import { O } from "@mobily/ts-belt";

export const RefreshAtom = atom(0)
export const IsFreshAtom = atom(false)
export const IsOnline = atom(true)

export const PatientAsyncAtom = atom(
  async (get) => {
    get(RefreshAtom)
    const filter = get(PatientFilterAtom)
    const data: dBFilter = {
      Page: { PageIndex: filter.current_page, PageSize: filter.page_size },
    }
    if (filter.key_word && filter.key_type) {
      data.Fuzzy = [{ Key: filter.key_type, Value: filter.key_word }]
    }
    if (filter.advanced_filter?.start_date && filter.advanced_filter.end_date) {
      const start = filter.advanced_filter.start_date
      const end = filter.advanced_filter.end_date
      const date = filterBulder<PatientStudyItem>()
        .Where(p => start ? p("registerTime", ">=", start) : p(true))
        .Where(p => end ? p("registerTime", "<=", end) : p(true)).Done()
      data.Where = date.Where
    }
    try {
      await sleep(0.15)
      const result = await patientApiClient.getPatientListByFilter(data)
      if (get(IsFreshAtom)) { message.success("刷新成功") }
      return result
    } catch (e: any) {
      const isOnline = get(IsOnline)
      if (!isOnline) {
        message.error("网络错误")
      } else {
        if (get(IsFreshAtom)) {
          message.error("刷新失败，错误信息： " + e.message)
          return { totalPage: 1, value: [] }
        }
        console.log(e.message)
        message.error(e.message)
      }
      return { totalPage: 1, value: [] }
    }
  }
)

export const PatientAtom = atom<PatientStudyItem[]>([])

export const CurrentPatientStudyAtom = atom<PatientFilterResponse>({
  totalPage: 1, value: []
})

export async function sleep(seconds: number) {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}
export const SelectedPatientStudyAtom = atom(O.makeNone<SelectedPatientStudy>())