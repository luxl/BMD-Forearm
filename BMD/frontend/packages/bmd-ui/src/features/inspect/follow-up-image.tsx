import { FC, useState } from "react";
import style from "@styles/features/inspect/follow-up-image.module.scss"
import csn from "classnames"
import { Button, Table, Tooltip } from "antd";
import { ColumnsType } from "antd/es/table";
import { StudyItem } from "@schema/study/study-item-schema";
import { DateTime } from "luxon";
import { DownOutlined, UpOutlined } from "@ant-design/icons"

type DataType = { key: string } & StudyItem

export const FollowUpImage: FC<{}> = () => {
  const [showStudyList, setStudyList] = useState(false)
  const data: DataType[] = [
    {
      key: '1',
      id: "asdfasddfasdf",
      patientId: "asdfasdfd",
      patientSex: "Female",
      patientAge: 12,
      patientHight: 34,
      patientWeight: 34,
      operatorId: "",
      requestingDoctorId: "",
      requestingDepartmentId: "",
      riskFactorId: null,
      createdAt: null,
      scanNames: ["左侧股骨", "正位脊柱", "正位脊柱", "正位脊柱"]
    },
    {
      key: '2',
      id: "asdfasddfasdf",
      patientId: "asdfasdfd",
      patientSex: "Female",
      patientAge: 12,
      patientHight: 34,
      patientWeight: 34,
      operatorId: "",
      requestingDoctorId: "",
      requestingDepartmentId: "",
      riskFactorId: null,
      createdAt: null,
      scanNames: ["左侧股骨", "正位脊柱"]
    },
  ];

  return <div className={style.main}>
    <div className={style.theme}>随访影像</div>
    <div className={style.content}>
      <div className={csn(style.left, showStudyList ? style.show : "", data.length === 0 ? "hidden" : "")}>
        <div className={csn(style.tableBox, showStudyList ? style.showTable : "", "flex ")}>
          <div className={style.table}>
            <Table
              columns={columns}
              dataSource={data}
              showHeader={false}
              pagination={false}
              size="large"
            />
          </div>
          <Button className={style.btn} type="text"
            onClick={() => setStudyList(!showStudyList)}>
            {!showStudyList ? <DownOutlined /> : <UpOutlined />}
          </Button>
        </div>
      </div>
      <div className={style.image}>图像</div>
    </div>
  </div>
}
const columns: ColumnsType<DataType> = [
  {
    title: '检查项目',
    dataIndex: 'scanNames',
    key: 'scanNames',
    width: 180,
    render: (scanNames: string[]) => <div>
      <Tooltip title={scanNames.join("+")}>
        <div className={style.scanName}>{scanNames.join("+")}</div>
      </Tooltip>
    </div>,
  },
  {
    title: '受检时间',
    dataIndex: 'createdAt',
    key: 'createdAt',
    render: (createdAt) => {
      return <div>{createdAt ? DateTime.fromISO(createdAt).toFormat('yyyy/LL/dd') : "_"}</div>
    }
  },
  {
    title: '受检年龄',
    dataIndex: 'patientAge',
    key: 'patientAge',
    render: (age) => {
      return <div>{age + "Y"}</div>
    }
  },
  {
    title: '身高',
    dataIndex: 'patientHight',
    key: 'patientHight',
    render: (patientHight) => {
      return <div>{patientHight + "cm"}</div>
    }
  },
  {
    title: '体重',
    dataIndex: 'patientWeight',
    key: 'patientWeight',
    render: (patientWeight) => {
      return <div>{patientWeight + "kg"}</div>
    }
  },
];

