import { DownOutlined, UpOutlined } from "@ant-design/icons";
import { filterBulder } from "@api/db-filter";
import { studyApiClient } from "@api/study-api";
import { CurrentScanIdAtom, ProtocolDetailsAtom, SelectedScanIdAtom } from "@atoms/study/protocol-scan-atom";
import { A, ADR, F, O, pipe } from "@mobily/ts-belt";
import { StudyItem } from "@schema/study/study-item-schema";
import style from "@styles/features/inspect/follow-up-image.module.scss";
import { Button, Empty, Table, Tooltip, message } from "antd";
import { ColumnsType } from "antd/es/table";
import csn from "classnames";
import { useAtom } from "jotai";
import { DateTime } from "luxon";
import { FC, useEffect, useState, useMemo } from "react";
import { P, match } from "ts-pattern";

type DataType = { key: string } & StudyItem
type ScanQueueItem = {
  scanId: string,
  type: string
}

export const FollowUpImage: FC<{ patientId: string, studyId: string }> = ({ patientId, studyId }) => {
  const [protocolDetails, setProtocolDetails] = useAtom(ProtocolDetailsAtom)
  const [selectedScanId, setSelectedScanId] = useAtom(SelectedScanIdAtom)
  const [showStudyListStatus, setStudyListStatus] = useState(false)
  const [studyList, setStudyList] = useState<DataType[]>([])
  const [selectedStudyId, setSelectedStudyId] = useState("")
  const [selectedStudyScanImageId, setSelectedStudyScanImageId] = useState("")
  const [scanTypes, setScanTypes] = useState<string[]>([])

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } })
    }
    getStudyItem().then(data => {
      const scanTypes = pipe(
        data.scanNameWithType,
        O.fromNullable,
        O.flatMap(s => s.map(v => v.type ? v.type : "")),
        O.getWithDefault([] as string[]),
        F.toMutable
      )
      setScanTypes(scanTypes)
    }).catch(err => console.log(err.message))

  }, [studyId])

  useEffect(() => {
    const getStudyList = async () => {
      const data = filterBulder<StudyItem>()
        .Where(p => patientId ? p("patientId", "==", patientId) : p(true))
        .Where(p => studyId ? p("id", "!=", studyId) : p(true))
        .Done()
      return await studyApiClient.getStudyList(data, { queries: { containScanResult: true } })
    }
    getStudyList().then(data => {
      const list = pipe(
        data.value,
        A.filter(s => {
          const scanModes = s.scanNameWithType?.map(v => v.type)
          if (!scanModes) return false
          return match(pipe(scanTypes, A.intersection(scanModes), A.isNotEmpty))
            .with(true, () => true).otherwise(() => false)
        }),
      )
      const x = pipe(
        list,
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
  }, [patientId, scanTypes])

  const scanItems = useMemo(() => {
    return match(protocolDetails)
      .with(ADR.CompleteOk(P.select()), p => {
        return p.scans.filter(s => s.scan.id === selectedScanId).map(s => ({
          scanId: s.scan.id,
          type: s.scan.scanType
        }))
      })
      .with(ADR.CompleteError(P.select()), e => {
        message.error("获取扫描信息失败")
        return A.makeEmpty<ScanQueueItem>()
      })
      .otherwise(() => A.makeEmpty<ScanQueueItem>())
  }, [protocolDetails])

  const setRowClassName = (record: DataType) => {
    return selectedStudyId === record.id ? 'selectedRow' : '';
  }
  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        setSelectedStudyId(record.id)
        if (scanItems && scanItems[0] && scanItems[0].type) {
          const scan = record.scanNameWithType?.filter(s => s.type === scanItems[0]!.type)
          if (scan && scan[0] && scan[0].result?.image3DId) {
            setSelectedStudyScanImageId(scan[0].result.image3DId)
            console.log("image3DId", scan[0].result.image3DId)
          }
        }
      },
    };
  }
  return <div className={style.main}>
    <div className={style.theme}>随访影像</div>
    <div className={style.content}>
      <div className={csn(style.left, showStudyListStatus ? style.show : "", studyList.length === 0 ? "hidden" : "")}>
        <div className={csn(style.tableBox, showStudyListStatus ? style.showTable : "", "flex ")}>
          <div className={csn(style.table, !showStudyListStatus ? style.hiddenScrollbar : "",)}>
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
      <div className={style.image}>
        图像
        {/* <Empty image={Empty.PRESENTED_IMAGE_SIMPLE}></Empty> */}
      </div>
    </div>
  </div>
}
const columns: ColumnsType<DataType> = [
  {
    title: '检查项目',
    dataIndex: 'scanNameWithType',
    key: 'scanNameWithType',
    width: 180,
    render: (scanNameWithType: { name: string, type: string }[]) => <div>
      <Tooltip title={scanNameWithType.map(v => v.name).join("+")}>
        <div className={style.scanName}>{scanNameWithType.map(v => v.name).join("+")}</div>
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

