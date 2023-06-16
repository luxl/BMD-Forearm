import { PatientFilterAtom } from "@atoms/patient/patient-filter-atoms";
import style from "@styles/features/management/patient-table.module.scss";
import { DatePicker, Input, Select, SelectProps, Skeleton, Spin } from "antd";
import csn from "classnames";
import { useAtom } from "jotai/react";
import { FC, Suspense, useState } from "react";
import { PatientRegistration } from "./patient-registration";
import { PatientTableComponent } from "./patient-table-component";
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { DateTime } from "luxon";


const { RangePicker } = DatePicker;
const { Search } = Input;

export const PatientTable: FC<{}> = () => {
  const [filter, setFilter] = useAtom(PatientFilterAtom)
  const [type, setType] = useState("name")
  const [search, setSearch] = useState("")

  return (<div className={style.main}>
    <div className={csn(style.filter, "flex a-center j-between")}>
      <div className={csn(style.filterLeft, "flex")}>
        <RangePicker className={style.item} size="large"
          onChange={(dates: null | (Dayjs | null)[], dateStrings: string[]) => {
            if (dateStrings) {
              filter.advanced_filter = {
                start_date: dateStrings[0] ? DateTime.fromISO(dateStrings[0]) : undefined,
                end_date: dateStrings[1] ? DateTime.fromISO(dateStrings[1]) : undefined
              }
              setFilter({ ...filter })
            }
          }} />
        <Search size="large" className={style.item}
          value={search}
          addonBefore={
            <Select defaultValue="name"
              style={{ width: 80 }}
              options={searchFilter}
              value={type}
              onChange={setType}
            />
          }
          placeholder="请输入内容" allowClear
          onChange={e => {
            setSearch(e.target.value)
          }}
          onSearch={(e) => {
            filter.key_type = type
            filter.key_word = e
            setFilter({ ...filter })
          }}
        />
      </div>
      <div className={style.add}>
        <PatientRegistration />
      </div>
    </div>
    <div className={style.table}>
      <Suspense fallback={
        <div style={{ padding: "2.4rem", position: "relative" }}>
          <Spin size="large" style={{ position: "absolute", left: "50%", top: "40%" }} />
          {[1, 2, 3, 4, 5, 6, 7,].map((v, k) => {
            return <Skeleton.Input block active key={k} style={{ marginBottom: "1.6rem" }} />
          })}
        </div>
      }>
        <PatientTableComponent />
      </Suspense>
    </div>
  </div>)

}

const searchFilter: SelectProps['options'] = [
  {
    label: "ID",
    value: "id"
  },
  {
    label: "姓名",
    value: "name"
  },
  {
    label: "性别",
    value: "currentSex"
  },
]
