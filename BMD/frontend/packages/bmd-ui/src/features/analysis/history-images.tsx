import { DownOutlined, UpOutlined } from "@ant-design/icons"
import { filter as doFilter, F as f$ } from "@api/db-filter"
import { studyApiClient } from "@api/study-api"
import { CurrentAnalysisScanTypeAtom } from "@atoms/analysis/analysis-atom"
import { A, F, O, pipe } from "@mobily/ts-belt"
import {
  StudyItem,
  StudyProtocolItem,
  studyItemSchema,
} from "@schema/study/study-item-schema"
import style from "@styles/features/analysis/history-images.module.scss"
import { Button, Empty, Table, Tooltip, message } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"
import OrthostaticSpineIcon from "@assets/icons/body-parts/OrthostaticSpine.svg"
import LeftFemurIcon from "@assets/icons/body-parts/LeftFemur.svg"
import RightFemurIcon from "@assets/icons/body-parts/RightFemur.svg"
import AtypicalFemurFractureIcon from "@assets/icons/body-parts/AtypicalFemurFracture.svg"
import BiFemurIcon from "@assets/icons/body-parts/BiFemur.svg"
import ForearmIcon from "@assets/icons/body-parts/Forearm.svg"
import FullBodyIcon from "@assets/icons/body-parts/FullBody.svg"
import HandIcon from "@assets/icons/body-parts/Hand.svg"
import LateralSpineIcon from "@assets/icons/body-parts/LateralSpine.svg"
import OrthopedicHipIcon from "@assets/icons/body-parts/OrthopedicHip.svg"
import OrthopedicKneeIcon from "@assets/icons/body-parts/OrthopedicKnee.svg"
import SmallAnimalIcon from "@assets/icons/body-parts/SmallAnimal.svg"

type DataType = { key: string } & StudyItem

export const HistoryImages: FC<{ studyId: string }> = ({ studyId }) => {
  const [showStudyListStatus, setStudyListStatus] = useState(false)
  const [studyList, setStudyList] = useState<DataType[]>([])
  const [scanTypes, setScanTypes] = useState<string[]>([])
  const [selectedStudyId, setSelectedStudyId] = useState("")
  const [patientId, setPatientId] = useState("")
  const currentScanType = useAtomValue(CurrentAnalysisScanTypeAtom)
  const [selectedStudyScanImageId, setSelectedStudyScanImageId] = useState("")

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } })
    }
    getStudyItem()
      .then((data) => {
        const scanTypes = pipe(
          data.protocols,
          O.fromNullable,
          O.flatMap(A.head),
          O.flatMap((s) => s.scans?.flatMap((v) => (v.type ? v.type : ""))),
          O.getWithDefault([] as string[]),
          F.toMutable,
        )
        setScanTypes(scanTypes)
        setPatientId(data.patientId)
      })
      .catch((err) => console.log(err.message))
  }, [studyId])

  useEffect(() => {
    const getStudyList = async () => {
      const data = doFilter(studyItemSchema)
        .Where((p, $) =>
          patientId ? $(p.patientId, "==", patientId) : $(f$.true),
        )
        .Where((p, $) => (studyId ? $(p.id, "!=", studyId) : $(f$.true)))
        .Done()
      return await studyApiClient.getStudyList(data, {
        queries: { containScanResult: true },
      })
    }
    getStudyList()
      .then((data) => {
        const list = pipe(
          data.value,
          A.filter((s) => {
            const scanModes = s.protocols?.flatMap(
              (v) => v.scans?.flatMap((s) => s.type),
            )
            if (!scanModes) return false
            return match(
              pipe(scanTypes, A.intersection(scanModes), A.isNotEmpty),
            )
              .with(true, () => true)
              .otherwise(() => false)
          }),
        )
        const x = pipe(
          list,
          A.map((s) => {
            return {
              key: s.id,
              ...s,
            }
          }),
          F.toMutable,
        )
        setStudyList(x)
      })
      .catch((err) => console.log(err.message))
  }, [patientId])

  const setRowClassName = (record: DataType) => {
    return selectedStudyId === record.id ? "selectedRow" : ""
  }
  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        setSelectedStudyId(record.id)
        const scan = pipe(
          record.protocols,
          O.fromNullable,
          O.flatMap(
            A.flatMap(
              (s) => s.scans?.filter((v) => v.type === currentScanType),
            ),
          ),
          O.flatMap(A.head),
        )
        if (scan && scan.result) {
          setSelectedStudyScanImageId(scan.result.highEnergyImage ?? "")
        } else {
          message.info("暂无图像")
        }
      },
    }
  }

  return (
    <div className={style.main}>
      <div
        className={csn(
          style.left,
          showStudyListStatus ? style.show : "",
          studyList.length === 0 ? "hidden" : "",
        )}
      >
        <div
          className={csn(
            style.tableBox,
            showStudyListStatus ? style.showTable : "",
            "flex ",
          )}
        >
          <div
            className={csn(
              style.table,
              !showStudyListStatus ? style.hiddenScrollbar : "",
            )}
          >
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
          <Button
            className={style.btn}
            type="text"
            onClick={() => setStudyListStatus(!showStudyListStatus)}
          >
            {!showStudyListStatus ? <DownOutlined /> : <UpOutlined />}
          </Button>
        </div>
      </div>
      <div className={style.image}>
        {selectedStudyScanImageId ? (
          <div>图像</div>
        ) : (
          <Empty
            className={style.empty}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          ></Empty>
        )}
      </div>
    </div>
  )
}
const columns: ColumnsType<DataType> = [
  {
    title: "检查项目",
    dataIndex: "protocols",
    key: "protocols",
    width: 180,
    render: (protocols: StudyProtocolItem[]) => (
      <div>
        <Tooltip
          title={protocols
            .flatMap((v) => v.scans?.flatMap((v) => v.name))
            .join("+")}
        >
          <div className={csn(style.scanName, "flex a-center")}>
            <div className={style.icon}>
              {match(
                protocols
                  .flatMap((v) =>
                    v.scans ? v.scans.flatMap((s) => s.type) : "",
                  )
                  .join("with"),
              )
                .with("LeftFemur", () => <LeftFemurIcon />)
                .with("RightFemur", () => <RightFemurIcon />)
                .with("LateralSpine", () => <LateralSpineIcon />)
                .with("OrthopedicKnee", () => <OrthopedicKneeIcon />)
                .with("FullBody", () => <FullBodyIcon />)
                .with("SmallAnimal", () => <SmallAnimalIcon />)
                .with("Forearm", () => <ForearmIcon />)
                .with("BiFemur", () => <BiFemurIcon />)
                .with("Hand", () => <HandIcon />)
                .with("OrthopedicHip", () => <OrthopedicHipIcon />)
                .with("OrthostaticSpine", () => <OrthostaticSpineIcon />)
                .with("AtypicalFemurFracture", () => (
                  <AtypicalFemurFractureIcon />
                ))
                .with("LeftFemurWithOrthostaticSpine", () => <LeftFemurIcon />)
                .otherwise(() => (
                  <LeftFemurIcon />
                ))}
            </div>
            {protocols
              .flatMap((v) => v.scans?.flatMap((v) => v.name))
              .join("+")}
          </div>
        </Tooltip>
      </div>
    ),
  },
  {
    title: "受检时间",
    dataIndex: "createdAt",
    key: "createdAt",
    render: (createdAt) => {
      return (
        <div>
          {createdAt ? DateTime.fromISO(createdAt).toFormat("yyyy/LL/dd") : "_"}
        </div>
      )
    },
  },
  {
    title: "受检年龄",
    dataIndex: "patientAge",
    key: "patientAge",
    render: (age) => {
      return <div>{age + "Y"}</div>
    },
  },
  {
    title: "身高",
    dataIndex: "patientHight",
    key: "patientHight",
    render: (patientHight) => {
      return <div>{patientHight + "cm"}</div>
    },
  },
  {
    title: "体重",
    dataIndex: "patientWeight",
    key: "patientWeight",
    render: (patientWeight) => {
      return <div>{patientWeight + "kg"}</div>
    },
  },
]
