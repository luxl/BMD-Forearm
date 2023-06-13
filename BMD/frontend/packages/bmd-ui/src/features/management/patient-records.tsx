import { FC } from "react"
import style from "@styles/features/management/patient-records.module.scss"
import csn from "classnames"
import { Button, Table } from "antd";
import { ColumnsType } from "antd/es/table";

interface DataType {
  key: string;
  name: string;
  age: number;
  address: string;
}
const data: DataType[] = [
  {
    key: '1',
    name: 'John Brown',
    age: 32,
    address: 'New York No. 1 Lake Park',
  },
  {
    key: '2',
    name: 'Joe Black',
    age: 42,
    address: 'London No. 1 Lake Park',
  },
  {
    key: '3',
    name: 'Jim Green',
    age: 32,
    address: 'Sydney No. 1 Lake Park',
  },
  {
    key: '4',
    name: 'Jim Red',
    age: 32,
    address: 'London No. 2 Lake Park',
  },
];

export const PatientRecords: FC<{}> = () => {
  return <div className={style.main}>
    <div className={csn(style.theme, "flex a-center j-between ")}>
      <div className={style.title}>检查记录</div>
      <div className={csn(style.btns, "flex a-center")}>
        <Button className={style.btn} size="large">新建检查</Button>
        <Button className={style.btn} size="large">查看分析</Button>
        <Button className={style.btn} size="large">创建报告</Button>
      </div>
    </div>
    <div className={style.table}>
      <Table className={style.tableBox} columns={columns} dataSource={data} />
    </div>
  </div>
}
const columns: ColumnsType<DataType> = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: 'Age',
    dataIndex: 'age',
    key: 'age',
  },
  {
    title: 'Address',
    dataIndex: 'address',
    key: 'address',
  },
];