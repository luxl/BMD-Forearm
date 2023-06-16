import FemaleIcon from "@assets/icons/management/female.svg";
import MaleIcon from "@assets/icons/management/male.svg";
import OtherIcon from "@assets/icons/management/other.svg";
import style from "@styles/features/management/patient-table.module.scss";
import { Button, DatePicker, Input, Select, SelectProps, Table } from "antd";
import { ColumnsType } from "antd/es/table";
import { PaginationProps } from "antd/lib/pagination";
import csn from "classnames";
import { DateTime } from "luxon";
import { FC, useEffect, useState } from "react";
import { match } from "ts-pattern";
import { PatientRegistration } from "./patient-registration";
import { useAtom, useAtomValue } from "jotai/react";
import { PatientAtom } from "@atoms/management/patient-atom";


interface DataType {
  key: string;
  pid: string;
  name: string;
  sex: string;
  birthday: DateTime
  registerTime: DateTime
}
const data: DataType[] = [
  {
    key: '1',
    name: '李菲',
    pid: "20230235523",
    sex: "male",
    birthday: DateTime.now(),
    registerTime: DateTime.now(),
  },
  {
    key: '2',
    name: '李菲',
    pid: "20230235523",
    sex: "other",
    birthday: DateTime.now(),
    registerTime: DateTime.now(),
  },
  {
    key: '3',
    name: '李菲',
    pid: "20230235523",
    sex: "male",
    birthday: DateTime.now(),
    registerTime: DateTime.now(),
  },
  {
    key: '4',
    name: '李菲',
    pid: "20230235523",
    sex: "female",
    birthday: DateTime.now(),
    registerTime: DateTime.now(),
  },
  {
    key: '5',
    name: '李菲',
    pid: "20230235523",
    sex: "female",
    birthday: DateTime.now(),
    registerTime: DateTime.now(),
  },
]

export const PatientTable: FC<{ onShowRecord: (show: boolean) => void }> = ({ onShowRecord }) => {
  const { RangePicker } = DatePicker;
  const { Search } = Input;
  const [data, setData] = useState<DataType[]>([])
  const patients = useAtomValue(PatientAtom)

  useEffect(() => {
    console.log(patients)
  }, [patients])
  const onSearch = (value: string) => console.log(value);
  const pageChange: PaginationProps['onChange'] = (page, pageSize) => {
    console.log(page, pageSize)
  };
  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        onShowRecord(true)
      },
    };
  }

  return <div className={style.main}>
    <div className={csn(style.filter, "flex a-center j-between")}>
      <div className={csn(style.filterLeft, "flex")}>
        <RangePicker className={style.item} size="large" />
        <Search size="large" className={style.item}
          addonBefore={<Select defaultValue="name" style={{ width: 80 }} options={searchFilter} />}
          placeholder="请输入内容" allowClear onSearch={onSearch} />
      </div>
      <div className={style.add}>
        <PatientRegistration />
      </div>
    </div>
    <div className={style.table}>
      <Table
        className={style.tableBox}
        columns={columns}
        dataSource={data}
        size="middle"
        onRow={onClickRow}
        scroll={{ y: "calc(100vh - 380px)" }}
        pagination={{
          position: ["bottomRight"],
          size: "default",
          total: 100,
          current: 1,
          pageSize: 20,
          showTotal: (total, range) => `共 ${total} 项数据`,
          showSizeChanger: true,
          showQuickJumper: true,
          onChange: pageChange
        }} />
    </div>
  </div>
}
const columns: ColumnsType<DataType> = [
  {
    title: 'PID',
    dataIndex: 'pid',
    key: 'pid',
  },
  {
    title: '姓名',
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: '性别',
    dataIndex: 'sex',
    key: 'sex',
    render: (sex) => {
      return <div>{
        match(sex).with("male", () => <MaleIcon />).with("female", () => <FemaleIcon />).otherwise(() => <OtherIcon />)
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
        <Button type="link">编辑</Button>
        <Button type="link">删除</Button>
        <Button type="link">锁定</Button>
      </div>
    }
  },
]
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
    value: "sex"
  },
]
