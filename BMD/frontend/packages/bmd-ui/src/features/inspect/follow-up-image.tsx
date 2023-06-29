import { FC, useState, useEffect } from "react";
import style from "@styles/features/inspect/follow-up-image.module.scss"
import csn from "classnames"
import { Button, Table, Tooltip } from "antd";
import { ColumnsType } from "antd/es/table";
import { StudyItem } from "@schema/study/study-item-schema";
import { DateTime } from "luxon";
import { DownOutlined, UpOutlined } from "@ant-design/icons"
import { A, F, pipe } from "@mobily/ts-belt";
import { studyApiClient } from "@api/study-api";
import { patientApiClient } from "@api/patient-api";
import { filterBulder } from "@api/db-filter";

type DataType = { key: string } & StudyItem

export const FollowUpImage: FC<{ studyId: string }> = ({ studyId }) => {
  const [showStudyListStatus, setStudyListStatus] = useState(false)
  const [patientId, setPatientId] = useState("")
  const [studyList, setStudyList] = useState<DataType[]>([])
  const [selectedStudyId, setSelectedStudyId] = useState("") // 根据studyId获取随访影像

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } })
    }
    getStudyItem().then(data => {
      setPatientId(data.patientId)
    }).catch(err => console.log(err.message))
  }, [])
  useEffect(() => {
    const getStudyList = async () => {
      const data = filterBulder<StudyItem>()
        .Where(p => patientId ? p("patientId", "==", patientId) : p(true))
        .Done()
      return await studyApiClient.getStudyList(data)
    }
    getStudyList().then(data => {
      const x = pipe(
        data.value,
        A.map((s) => {
          return {
            key: s.id,
            ...s
          }
        }),
        F.toMutable
      )
      setStudyList(x)
    }).catch(err => console.log(err.message))
  }, [patientId])

  const setRowClassName = (record: DataType) => {
    return selectedStudyId === record.id ? 'selectedRow' : '';
  }
  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        setSelectedStudyId(record.id)
      },
    };
  }
  return <div className={style.main}>
    <div className={style.theme}>随访影像</div>
    <div className={style.content}>
      <div className={csn(style.left, showStudyListStatus ? style.show : "", studyList.length === 0 ? "hidden" : "")}>
        <div className={csn(style.tableBox, showStudyListStatus ? style.showTable : "", "flex ")}>
          <div className={style.table}>
            <Table
              columns={columns}
              dataSource={studyList}
              showHeader={false}
              pagination={false}
              size="large"
              onRow={onClickRow}
              rowClassName={setRowClassName}
            />
          </div>
          <Button className={style.btn} type="text"
            onClick={() => setStudyListStatus(!showStudyListStatus)}>
            {!showStudyListStatus ? <DownOutlined /> : <UpOutlined />}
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

