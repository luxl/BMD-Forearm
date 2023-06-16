import { dBFilter, filterBulder } from "@api/db-filter";
import { patientApiClient } from "@api/patient-api";
import { PatientStudyFilter } from "@schema/management/filter-schema";
import { PatientFilterResponse, PatientStudyItem } from "@schema/management/patient-item.schema";
import { message } from "antd";
import { atom } from "jotai/vanilla";
import { PatientFilterAtom } from "./patient-filter-atoms";
import { DateTime } from "luxon";

export const RefreshAtom = atom(0)
export const IsFreshAtom = atom(false)
export const IsOnline = atom(true)

export const PatientAtom = atom(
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
      const start = filter.advanced_filter.start_date.toFormat("yyyy-LL-dd")
      const end = filter.advanced_filter.end_date.toFormat("yyyy-LL-dd")
      data.Where = [start, end]
    }
    try {
      await sleep(0.15)
      const result = await patientApiClient.getPatientListByFilter(data)
      if (get(IsFreshAtom)) { message.success("刷新成功") }
      console.log("请求成功", result)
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

export async function sleep(seconds: number) {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}