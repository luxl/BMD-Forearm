import { FC } from "react"
import style from "@styles/features/management/patient-records.module.scss"
import csn from "classnames"
import { Button, Table, Tooltip } from "antd";
import { ColumnsType } from "antd/es/table";
import { DateTime } from "luxon";
import { match } from "ts-pattern";
import MaleIcon from "@assets/icons/management/male.svg"
import FemaleIcon from "@assets/icons/management/female.svg"
import OtherIcon from "@assets/icons/management/other.svg"
import { PaginationProps } from "antd/lib/pagination";
import { pipe, A, S } from "@mobily/ts-belt"
import { useLocation } from "wouter";

interface DataType {
  key: string
  checks: string[]
  age: number
  height: number
  weight: number
  checkTime: DateTime
}
const data: DataType[] = [
  {
    key: '1',
    checks: ["左侧股骨", "正位脊柱" + "右侧位脊柱"],
    age: 50,
    height: 187,
    weight: 65,
    checkTime: DateTime.now(),
  },
  {
    key: '2',
    checks: ["左侧股骨", "正位脊柱"],
    age: 50,
    height: 187,
    weight: 65,
    checkTime: DateTime.now(),
  },
  {
    key: '3',
    checks: ["左侧股骨", "正位脊柱"],
    age: 50,
    height: 187,
    weight: 65,
    checkTime: DateTime.now(),
  },
  {
    key: '4',
    checks: ["左侧股骨", "正位脊柱"],
    age: 50,
    height: 187,
    weight: 65,
    checkTime: DateTime.now(),
  },

];

export const PatientRecords: FC<{}> = () => {
  const [location, setLocation] = useLocation();

  const pageChange: PaginationProps['onChange'] = (page, pageSize) => {
    console.log(page, pageSize)
  };

  return <div className={style.main}>
    <div className={csn(style.theme, "flex a-center j-between ")}>
      <div className={style.title}>检查记录</div>
      <div className={csn(style.btns, "flex a-center")}>
        {btnList.map((v, i) => {
          return (<Button className={style.btn} key={i}
            size="large"
            disabled={v.disabled}
            onClick={() => v.url ? setLocation(v.url) : ""}
          >{v.label}</Button>)
        })}
      </div>
    </div>
    <div className={style.table}>
      <Table className={style.tableBox}
        columns={columns}
        dataSource={data}
        size="middle"
        scroll={{ y: "calc(100vh - 420px)" }}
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
    title: '检查项目',
    dataIndex: 'checks',
    key: 'checks',
    width: 150,
    render: (checks: string[]) => {
      const content = pipe(
        checks,
        A.join(" + "),
      )
      return <div className={style.checks}>
        <Tooltip title={content} >
          <div className={style.check}>{content}</div>
        </Tooltip>
      </div>
    }
  },
  {
    title: '受检时间',
    dataIndex: 'checkTime',
    key: 'checkTime',
    render: (checkTime) => {
      return <div>{DateTime.fromISO(checkTime).toFormat('yyyy/LL/dd')}</div>
    }
  },
  {
    title: '受检年龄',
    dataIndex: 'age',
    key: 'age',
    render: (age) => {
      return <div>{age + "Y"}</div>
    }
  },
  {
    title: '身高',
    dataIndex: 'height',
    key: 'height',
    render: (height) => {
      return <div>{height + "cm"}</div>
    }
  },
  {
    title: '体重',
    dataIndex: 'weight',
    key: 'weight',
    render: (weight) => {
      return <div>{weight + "kg"}</div>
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
];
const btnList: {
  label: string,
  disabled: boolean
  url: string
}[] = [
    {
      label: "新建检查",
      disabled: false,
      url: "/inspect"
    },
    {
      label: "查看分析",
      disabled: false,
      url: "/analysis"
    },
    {
      label: "创建报告",
      disabled: false,
      url: "/report"
    },
  ]