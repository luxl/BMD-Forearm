import { patientApiClient } from "@api/patient-api";
import FemaleIcon from "@assets/icons/management/female.svg";
import MaleIcon from "@assets/icons/management/male.svg";
import OtherIcon from "@assets/icons/management/other.svg";
import { PatientAsyncAtom, PatientAtom, SelectedPatientStudyAtom, } from "@atoms/patient/patient-atom";
import { PatientFilterAtom, RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms";
import { A, F, O, pipe } from "@mobily/ts-belt";
import { PatientFilterResponse, PatientStudyItem, SelectedPatientStudy } from "@schema/patient/patient-item-schema";
import style from "@styles/features/management/patient-table.module.scss";
import { Button, Popconfirm, Skeleton, Spin, Table, message } from "antd";
import { ColumnsType } from "antd/es/table";
import { PaginationProps } from "antd/lib/pagination";
import { useAtom, useSetAtom } from "jotai/react";
import { DateTime } from "luxon";
import { FC, useEffect, useMemo, useState } from "react";
import { match } from "ts-pattern";
import { PatientChange } from "./patient-change";
import { loadable } from "jotai/utils";

type DataType = PatientStudyItem & {
  key: React.Key
}

export const PatientTableComponent: FC<{}> = () => {
  const [data, setData] = useState<DataType[]>([])
  const loadableAtom = loadable(PatientAsyncAtom)
  const [patientsLoadable] = useAtom(loadableAtom)
  const setPatients = useSetAtom(PatientAtom)
  const refresh = useSetAtom(RefreshImageManagementPageAtom)
  const [selectedPatientIds, setSelectedPatientIds] = useAtom(SelectedPatientStudyAtom)
  const [filter, setFilter] = useAtom(PatientFilterAtom)
  const [isChangePatient, setChangePatient] = useState(false)
  const [changeId, setChangeId] = useState<string>("")
  const [totalCount, setTotalCount] = useState(0)

  const patients = useMemo(() => {
    return patientsLoadable.state === "hasData" ? patientsLoadable.data as PatientFilterResponse :
      { value: [], totalCount: 0, totalPage: 0 }
  }, [patientsLoadable])

  useEffect(() => {
    const x = pipe(
      patients.value,
      A.map((s) => {
        return {
          key: s.id,
          ...s
        }
      }),
      F.toMutable
    )
    setData(x)
    setTotalCount(patients.totalCount)
    setPatients(patients.value)
  }, [patients])

  useEffect(() => {
    return () => {
      setSelectedPatientIds(O.makeNone<SelectedPatientStudy>())
    }
  }, [])

  const pageChange: PaginationProps['onChange'] = (page, pageSize) => {
    filter.current_page = page
    filter.page_size = pageSize
    setFilter({ ...filter })
  };

  const setRowClassName = (record: DataType) => {
    return selectedPatientIds?.patient_id === record.id ? 'selectedRow' : '';
  }

  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        if (record.id === selectedPatientIds?.patient_id) return
        setSelectedPatientIds({
          patient_id: record.id,
          study_id: null,
          protocol_id: null,
        })
      },
    };
  }
  const columns: ColumnsType<DataType> = [
    {
      title: 'PID',
      dataIndex: 'id',
      key: 'id',
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '性别',
      dataIndex: 'currentSex',
      key: 'currentSex',
      render: (sex) => {
        return <div>{
          match(sex).with("Male", () => <MaleIcon />).with("Female", () => <FemaleIcon />).otherwise(() => <OtherIcon />)
        }</div>
      }
    },
    {
      title: '出生日期',
      dataIndex: 'birthday',
      key: 'birthday',
      render: (birthday) => {
        return <div>{DateTime.fromISO(birthday).toFormat('yyyy/LL/dd')}</div>
      }
    },
    {
      title: '登记时间',
      dataIndex: 'registerTime',
      key: 'registerTime',
      render: (registerTime) => {
        return <div>{DateTime.fromISO(registerTime).toFormat('yyyy/LL/dd HH:mm:ss')}</div>
      }
    },
    {
      title: '操作',
      key: 'control',
      width: 200,
      render: (_, record) => {
        return <div>
          <Button style={{ width: "60px" }} type="link"
            onClick={() => {
              setChangeId(record.id)
              setChangePatient(true)
            }}
          >编辑</Button>
          <Popconfirm
            title={"确认删除该患者吗？"}
            okText="确认"
            onConfirm={async () => {
              try {
                await patientApiClient.deletePatient(
                  undefined,
                  { params: { id: record.id } }
                )
                message.success('删除成功');
                refresh()
              } catch (err: any) {
                message.error('删除失败，' + err.message);
              }
            }}
            cancelText="取消"
          >
            <Button style={{ width: "60px" }} type="link">删除</Button>
          </Popconfirm>
          <Button style={{ width: "60px" }} type="link">锁定</Button>
        </div>
      }
    },
  ]
  if (patientsLoadable.state === 'loading') {
    return <div style={{ padding: "2.4rem", position: "relative", width: "100%" }}>
      <Spin size="default" style={{ position: "absolute", left: "50%", top: "40%" }} />
      {[1, 2, 3, 4, 5, 6, 7,].map((v, k) => {
        return <Skeleton.Input block active key={k} style={{ marginBottom: "1.6rem" }} />
      })}
    </div>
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
        pagination={{
          position: ["bottomRight"],
          size: "default",
          total: patients.totalPage * filter.page_size,
          current: filter.current_page,
          pageSize: filter.page_size,
          showTotal: (total, range) => `共 ${totalCount} 项数据`,
          showSizeChanger: true,
          showQuickJumper: true,
          onChange: pageChange
        }} />
      <PatientChange
        id={changeId}
        open={isChangePatient}
        setOpen={setChangePatient}
        setChangeId={setChangeId}
      />
    </>
  )
}

