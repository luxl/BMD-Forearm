import { PatientFilterAtom } from "@atoms/patient/patient-filter-atoms"
import style from "@styles/features/management/patient-table.module.scss"
import { DatePicker, Input, Select, SelectProps } from "antd"
import csn from "classnames"
import type { Dayjs } from "dayjs"
import dayjs from "dayjs"
import { useAtom } from "jotai/react"
import { DateTime } from "luxon"
import { FC, useState } from "react"
import { PatientRegistration } from "./patient-registration"
import { PatientTableComponent } from "./patient-table-component"
import { SelectedPatientPageAtom } from "@atoms/study/patient-study-page-atom"

const { RangePicker } = DatePicker
const { Search } = Input

export const PatientTable: FC<{ open: boolean }> = ({ open }) => {
  const [filter, setFilter] = useAtom(PatientFilterAtom)
  const [type, setType] = useState<"externalId" | "name" | "currentSex">("name")
  const [timeType, setTimeType] = useState<
    "birthday" | "registerTime" | "inspectTime"
  >("birthday")
  const [search, setSearch] = useState("")
  const [currentPage, setCurrentPage] = useAtom(SelectedPatientPageAtom)

  return (
    <div className={style.main}>
      <div className={csn(style.filter, "flex a-center j-between")}>
        <div className={csn(style.filterLeft, "flex")}>
          <div className={csn(style.filterTimeBox, "flex a-center")}>
            <Select
              size="large"
              variant={"borderless"}
              style={{ width: 108 }}
              className={style.time}
              options={dateFilter}
              value={timeType}
              onChange={(e) => {
                setTimeType(e)
                if (
                  filter.advanced_filter &&
                  filter.advanced_filter.end_date &&
                  filter.advanced_filter.start_date
                ) {
                  filter.advanced_filter.type = e
                  filter.current_page = 1
                  setCurrentPage(1)
                  setFilter({ ...filter })
                }
              }}
            />
            <RangePicker
              className={csn(
                style.item,
                !open ? style.timeTime : style.openTimeTime,
              )}
              size="large"
              format={["YYYY-MM-DD", "YYYY/MM/DD", "YYYYMMDD"]}
              value={
                filter.advanced_filter &&
                filter.advanced_filter.start_date &&
                filter.advanced_filter.end_date
                  ? [
                      dayjs(filter.advanced_filter.start_date.toJSDate()),
                      dayjs(filter.advanced_filter.end_date.toJSDate()),
                    ]
                  : null
              }
              onChange={(
                dates: null | (Dayjs | null)[],
                dateStrings: string[],
              ) => {
                if (dateStrings) {
                  filter.advanced_filter = {
                    type: timeType,
                    start_date: dateStrings[0]
                      ? DateTime.fromISO(dateStrings[0])
                      : undefined,
                    end_date: dateStrings[1]
                      ? DateTime.fromISO(dateStrings[1])
                      : undefined,
                  }
                  filter.current_page = 1
                  setCurrentPage(1)
                  setFilter({ ...filter })
                }
              }}
            />
          </div>
          <Search
            size="large"
            className={csn(
              style.searchBox,
              !open ? style.item : style.searchItem,
            )}
            value={search}
            addonBefore={
              <Select
                defaultValue="name"
                style={{ width: 80, background: "#F3F3F3" }}
                options={searchFilter}
                value={type}
                onChange={setType}
              />
            }
            placeholder="请输入内容"
            allowClear
            onChange={(e) => {
              setSearch(e.target.value)
            }}
            onSearch={(e) => {
              filter.key_type = type
              filter.key_word = e
              filter.current_page = 1
              setCurrentPage(1)
              setFilter({ ...filter })
            }}
          />
        </div>
        <div className={style.add}>
          <PatientRegistration />
        </div>
      </div>
      <div className={style.table}>
        <PatientTableComponent />
      </div>
    </div>
  )
}

const searchFilter: SelectProps["options"] = [
  {
    label: "ID",
    value: "externalId",
  },
  {
    label: "姓名",
    value: "name",
  },
  {
    label: "性别",
    value: "currentSex",
  },
]
const dateFilter: SelectProps["options"] = [
  {
    label: "登记日期",
    value: "registerTime",
  },
  {
    label: "出生日期",
    value: "birthday",
  },
  {
    label: "检查日期",
    value: "inspectTime",
  },
]
