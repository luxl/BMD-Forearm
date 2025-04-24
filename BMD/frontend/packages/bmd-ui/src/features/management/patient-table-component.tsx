import { patientApiClient } from "@api/patient-api"
import DownOutlinedIcon from "@assets/icons/management/down-outlined.svg"
import FemaleIcon from "@assets/icons/management/female.svg"
import MaleIcon from "@assets/icons/management/male.svg"
import OtherIcon from "@assets/icons/management/other.svg"
import UpOutlinedIcon from "@assets/icons/management/up-outlined.svg"
import {
  PatientAsyncAtom,
  PatientAtom,
  SelectedPatientStudyAtom,
} from "@atoms/patient/patient-atom"
import {
  PatientFilterAtom,
  RefreshImageManagementPageAtom,
} from "@atoms/patient/patient-filter-atoms"
import { A, F, O, pipe } from "@mobily/ts-belt"
import {
  PatientFilterResponse,
  PatientStudyItem,
  SelectedPatientStudy,
} from "@schema/patient/patient-item-schema"
import style from "@styles/features/management/patient-table.module.scss"
import { Button, Popconfirm, Select, Table, Tooltip, message } from "antd"
import { ColumnsType } from "antd/es/table"
import { PaginationProps } from "antd/lib/pagination"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai/react"
import { loadable } from "jotai/utils"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"
import { PatientChange } from "./patient-change"
import { CaretUpOutlined, CaretDownOutlined } from "@ant-design/icons"
import {
  SelectedPatientPageAtom,
  SelectedStudyPageAtom,
} from "@atoms/study/patient-study-page-atom"

type DataType = PatientStudyItem & {
  key: React.Key
}

export const PatientTableComponent: FC<{}> = () => {
  const [data, setData] = useState<DataType[]>([])
  const loadableAtom = loadable(PatientAsyncAtom)
  const [patientsLoadable] = useAtom(loadableAtom)
  const setPatients = useSetAtom(PatientAtom)
  const refresh = useSetAtom(RefreshImageManagementPageAtom)
  const [selectedPatientIds, setSelectedPatientIds] = useAtom(
    SelectedPatientStudyAtom,
  )
  const [filter, setFilter] = useAtom(PatientFilterAtom)
  const [isChangePatient, setChangePatient] = useState(false)
  const [changeId, setChangeId] = useState<string>("")
  const [totalCount, setTotalCount] = useState(0)
  const [currentPage, setCurrentPage] = useAtom(SelectedPatientPageAtom)
  const setCurrentStudyPage = useSetAtom(SelectedStudyPageAtom)
  const [loading, setLoading] = useState(true)

  const patients = useMemo(() => {
    match(patientsLoadable.state === "loading")
      .with(true, () => setLoading(true))
      .otherwise(() => setLoading(false))
    return patientsLoadable.state === "hasData"
      ? (patientsLoadable.data as PatientFilterResponse)
      : { value: [], totalCount: 0, totalPage: 0 }
  }, [patientsLoadable])

  useEffect(() => {
    const x = pipe(
      patients.value,
      A.map((s) => {
        return {
          key: s.id,
          ...s,
        }
      }),
      F.toMutable,
    )
    setData(x)
    setTotalCount(patients.totalCount)
    setPatients(patients.value)
  }, [patients])

  const pageChange: PaginationProps["onChange"] = (page, pageSize) => {
    filter.current_page = page
    filter.page_size = pageSize
    setCurrentPage(page)
    setFilter({ ...filter })
  }

  const setRowClassName = (record: DataType) => {
    return selectedPatientIds?.patient_id === record.id ? "selectedRow" : ""
  }

  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        if (record.id === selectedPatientIds?.patient_id) return
        setSelectedPatientIds({
          patient_id: record.id,
          study_id: null,
          protocol_id: null,
          isAnalysed: false,
        })
        setCurrentStudyPage(1)
      },
    }
  }
  const SortComponent: FC<{ param: string }> = (param) => {
    return (
      <div
        className={csn(
          style.order,
          filter.order?.name === param.param ? style.columnActive : "",
          "flex column a-center",
        )}
      >
        <div className={filter.order?.sort === "asc" ? style.active : ""}>
          <CaretUpOutlined />
        </div>
        <div className={filter.order?.sort === "desc" ? style.active : ""}>
          <CaretDownOutlined />
        </div>
      </div>
    )
  }
  const columns: ColumnsType<DataType> = [
    {
      title: () => {
        return (
          <div
            className={csn(style.columnItem, "flex a-center ")}
            onClick={() => sort("externalId")}
          >
            ID
            <SortComponent param="externalId" />
          </div>
        )
      },
      dataIndex: "externalId",
      key: "externalId",
      width: "20.4%",
      render: (externalId) => {
        return (
          <Tooltip title={externalId}>
            <div className={"ellipsis"} style={{ width: "100%" }}>
              {externalId || "-"}
            </div>
          </Tooltip>
        )
      },
    },
    {
      title: () => {
        return (
          <div
            className={csn(style.columnItem, "flex a-center ")}
            onClick={() => sort("name")}
          >
            姓名
            <SortComponent param="name" />
          </div>
        )
      },
      dataIndex: "name",
      key: "name",
      width: "11.2%",
      render: (name) => {
        return (
          <Tooltip title={name}>
            <div className="ellipsis" style={{ width: "100%" }}>
              {name}
            </div>
          </Tooltip>
        )
      },
    },
    {
      title: () => {
        return (
          <div
            className={csn(style.columnItem, "flex a-center")}
            onClick={() => sort("currentSex")}
          >
            性别
            <SortComponent param="currentSex" />
          </div>
        )
      },
      dataIndex: "currentSex",
      key: "currentSex",
      width: "8.8%",
      render: (sex) => {
        return (
          <div>
            {match(sex)
              .with("Male", () => <MaleIcon />)
              .with("Female", () => <FemaleIcon />)
              .otherwise(() => (
                <OtherIcon />
              ))}
          </div>
        )
      },
    },
    {
      title: () => {
        return (
          <div
            className={csn(style.columnItem, "flex a-center")}
            onClick={() => sort("birthday")}
          >
            出生日期
            <SortComponent param="birthday" />
          </div>
        )
      },
      dataIndex: "birthday",
      key: "birthday",
      width: "14.4%",
      render: (birthday) => {
        return <div>{DateTime.fromISO(birthday).toFormat("yyyy/LL/dd")}</div>
      },
    },
    {
      title: () => {
        return (
          <div
            className={csn(style.columnItem, "flex a-center")}
            onClick={() => sort("registerTime")}
          >
            登记时间
            <SortComponent param="registerTime" />
          </div>
        )
      },
      dataIndex: "registerTime",
      key: "registerTime",
      width: "20.8%",
      render: (registerTime) => {
        return (
          <div>
            {DateTime.fromISO(registerTime).toFormat("yyyy/LL/dd HH:mm:ss")}
          </div>
        )
      },
    },
    {
      title: "操作",
      key: "control",
      width: "14.4%",
      render: (_, record) => {
        return (
          <div>
            <Button
              style={{ width: "45%" }}
              type="link"
              size="large"
              onClick={() => {
                setChangeId(record.id)
                setChangePatient(true)
              }}
            >
              编辑
            </Button>
            <Popconfirm
              title={"确认删除该患者吗？"}
              okText="确认"
              onConfirm={async () => {
                try {
                  await patientApiClient.deletePatient(undefined, {
                    params: { id: record.id },
                  })
                  message.success("删除成功")
                  refresh()
                  setSelectedPatientIds(O.makeNone())
                } catch (err: any) {
                  message.error("删除失败")
                }
              }}
              cancelText="取消"
            >
              <Button style={{ width: "45%" }} type="link" size="large">
                删除
              </Button>
            </Popconfirm>
          </div>
        )
      },
    },
  ]

  const sort = (classify: string) => {
    if (filter.order?.name === classify) {
      filter.order.sort = match(filter.order.sort)
        .with("asc", () => "desc")
        .with("desc", () => "default")
        .otherwise(() => "asc") as "asc" | "desc"
    } else {
      filter.order = {
        name: classify,
        sort: "asc",
      }
    }
    filter.current_page = 1
    setCurrentPage(1)
    setFilter({ ...filter })
  }
  return (
    <>
      <Table
        className={style.tableBox}
        columns={columns}
        dataSource={data}
        size="middle"
        onRow={onClickRow}
        rowClassName={setRowClassName}
        scroll={{ y: "calc(100vh - 380px)" }}
        loading={loading}
        pagination={{
          position: ["bottomRight"],
          size: "default",
          total: patients.totalPage * filter.page_size,
          current: currentPage,
          pageSize: filter.page_size,
          showTotal: (total, range) => `共 ${totalCount} 项数据`,
          showSizeChanger: true,
          showQuickJumper: false,
          onChange: pageChange,
          selectComponentClass: (props) => (
            <Select
              style={{ width: "80px" }}
              {...props}
              suffixIcon={
                <div style={{ fontSize: "14px", color: "#333" }}>条/页</div>
              }
              getPopupContainer={(trigger) => trigger.parentNode}
            >
              {[10, 20, 50, 100].map((option) => (
                <Select.Option key={option} value={option}>
                  {option} 条/页
                </Select.Option>
              ))}
            </Select>
          ),
        }}
      />
      <PatientChange
        type="edit"
        id={changeId}
        open={isChangePatient}
        setOpen={setChangePatient}
        setChangeId={setChangeId}
      />
    </>
  )
}
