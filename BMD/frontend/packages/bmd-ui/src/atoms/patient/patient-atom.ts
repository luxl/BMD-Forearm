import { dBFilter, filter as doFilter, F, SimpleKeyGetter } from "@api/db-filter";
import { patientApiClient } from "@api/patient-api";
import { O } from "@mobily/ts-belt";
import { PatientFilterResponse, PatientStudyItem, SelectedPatientStudy, patientItemSchema } from "@schema/patient/patient-item-schema";
import { message } from "antd";
import { atom } from "jotai/vanilla";
import { match } from "ts-pattern";
import { PatientFilterAtom } from "./patient-filter-atoms";
import { z } from "zod";

export const RefreshAtom = atom(0)
export const IsFreshAtom = atom(false)
export const IsOnline = atom(true)


export const PatientAsyncAtom = atom(
  async (get) => {
    get(RefreshAtom)
    const filter = get(PatientFilterAtom)
    const data: dBFilter = {
      Pname: "patient", Page: { PageIndex: filter.current_page, PageSize: filter.page_size },
    }
    if (filter.key_word && (filter.key_type === "name" || filter.key_type === "id")) {
      data.Fuzzy = [{ Key: filter.key_type, Value: filter.key_word }]
    }
    if (filter.key_word && filter.key_type === "currentSex") {
      let sex = "Other" as "Male" | "Female" | "Other"
      match(filter.key_word.search("男") !== -1).with(true, () => sex = "Male").otherwise(() => "")
      match(filter.key_word.search("女") !== -1).with(true, () => sex = "Female").otherwise(() => "")
      match(filter.key_word.search("其他") !== -1).with(true, () => sex = "Other").otherwise(() => "")
      const sexData = doFilter(patientItemSchema)
        .Where((p, $) => filter.key_word ? $(p.currentSex, "==", sex) : $(F.true))
        .Done()
      if (sexData.Where) {
        if (data.Where) {
          data.Where = data.Where?.concat(...sexData.Where)
        } else {
          data.Where = sexData.Where
        }
      }
    }
    if (filter.advanced_filter?.start_date && filter.advanced_filter.end_date) {
      const start = filter.advanced_filter.start_date
      const end = filter.advanced_filter.end_date
      let date = doFilter(patientItemSchema)
        .Where((p, $) => start ? $(p.registerTime, ">=", start) : $(F.true))
        .Where((p, $) => end ? $(p.registerTime, "<=", end) : $(F.true)).Done()
      match(filter.advanced_filter.type)
        .with("birthday", () => {
          date = doFilter(patientItemSchema)
            .Where((p, $) => start ? $(p.birthday, ">=", start) : $(F.true))
            .Where((p, $) => end ? $(p.birthday, "<=", end) : $(F.true)).Done()
        })
        .with("inspectTime", () => {
          date = doFilter(patientItemSchema)
            .Where((p, $) => start ? $(p.studies.Where((ps, ps$) => ps$(ps.createdAt, ">=", start)).Any()) : $(F.true))
            .Where((p, $) => end ? $(p.studies.Where((ps, ps$) => ps$(ps.createdAt, "<=", end)).Any()) : $(F.true))
            .Done()
        })
        .otherwise(() => { })
      if (date.Where) {
        if (data.Where) {
          data.Where = data.Where?.concat(...date.Where)
        } else {
          data.Where = date.Where
        }
      }
    }
    if (filter.order) {
      const orderData = doFilter(patientItemSchema)
      let orderName = (k: SimpleKeyGetter<z.infer<typeof patientItemSchema>>) => k.name
      match(filter.order.name)
        .with("pid", () => {
          orderName = (k: SimpleKeyGetter<z.infer<typeof patientItemSchema>>) => k.id
        })
        .with("currentSex", () => {
          orderName = (k: SimpleKeyGetter<z.infer<typeof patientItemSchema>>) => k.currentSex
        })
        .with("birthday", () => {
          // @ts-ignore
          orderName = (k: SimpleKeyGetter<z.infer<typeof patientItemSchema>>) => k.birthday
        })
        .with("registerTime", () => {
          // @ts-ignore
          orderName = (k: SimpleKeyGetter<z.infer<typeof patientItemSchema>>) => k.registerTime
        })
        .otherwise(() => { })
      const doOrder =
        filter.order.sort === "desc"
          ? orderData.OrderByDesc(orderName).Done()
          : orderData.OrderBy(orderName).Done()
      if (filter.order.sort !== "default") {
        data.OrderBy = doOrder.OrderBy
      }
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
  totalPage: 1, totalCount: 0, value: []
})

export async function sleep(seconds: number) {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}
export const SelectedPatientStudyAtom = atom(O.makeNone<SelectedPatientStudy>())