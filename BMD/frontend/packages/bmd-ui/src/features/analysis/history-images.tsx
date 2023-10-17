import { DownOutlined, UpOutlined } from "@ant-design/icons"
import { filter as doFilter, F as f$ } from "@api/db-filter"
import { studyApiClient } from "@api/study-api"
import { CurrentAnalysisScanTypeAtom } from "@atoms/analysis/analysis-atom"
import { A, D, F, O, S, pipe } from "@mobily/ts-belt"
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
import { FC, useEffect, useMemo, useState } from "react"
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
import { Viewer } from "@features/image/viewer"
import {
  ImageData,
  ProtocolType,
  ProtocolTypeZh,
} from "@atoms/study/protocol-scan-atom"
import { imageApiClient } from "@api/image-api"
import { doubleEnergyImageToImageState } from "@features/image/utils"
import { unpack } from "msgpackr"

type DataType = { key: string } & StudyItem

export const HistoryImages: FC<{ studyId: string }> = ({ studyId }) => {
  const [showStudyListStatus, setStudyListStatus] = useState(false)
  const [studyList, setStudyList] = useState<DataType[]>([])
  const [scanTypes, setScanTypes] = useState<string[]>([])
  const [patientId, setPatientId] = useState("")
  const currentScanType = useAtomValue(CurrentAnalysisScanTypeAtom) //当前选中类型
  const [selectedStudyId, setSelectedStudyId] = useState("") //选中历史studyId
  const [selectedStudyScanId, setSelectedStudyScanId] = useState("") //选中历史studyId中选中类型的scanId
  const [selectedStudyScanImageId, setSelectedStudyScanImageId] = useState("") //选中历史studyId中选中类型的iamgeId

  const [images, setImages] = useState<ImageData>(D.makeEmpty())
  const image = useMemo(
    () => (selectedStudyScanId ? images[selectedStudyScanId] : undefined),
    [images, selectedStudyScanId],
  )

  const tileAffine = useMemo(() => {
    if (!!image) {
      return image.meta.affine
    } else {
      return undefined
    }
  }, [image])

  // query image
  useEffect(() => {
    if (selectedStudyScanImageId === "" || selectedStudyScanId === undefined) {
      return
    }
    // do not query again if already exist
    if (selectedStudyScanId) {
      if (images[selectedStudyScanId]) {
        return
      }
    }

    pipe(
      selectedStudyScanId,
      O.match(async (scanId) => {
        await imageApiClient
          .getDoubleEnergyImageData({
            params: { scanId: scanId },
            responseType: "arraybuffer",
          })
          .then((img) => {
            try {
              const t = doubleEnergyImageToImageState(unpack(img))
              setImages((prev) => pipe(prev, D.set(scanId, t)))
            } catch (e) {
              console.error("parse double energy failed", e)
            }
          })
          .catch((e) => console.error("get image failed", e))
      }, F.ignore),
    )
  }, [selectedStudyScanImageId, selectedStudyScanId, images])

  useEffect(() => {
    const scan = pipe(
      studyList,
      O.fromNullable,
      O.flatMap((s) => s.filter((v) => v.id === selectedStudyId)),
      O.flatMap(
        A.flatMap(
          (s) =>
            s.protocols?.flatMap(
              (v) => v.scans?.filter((s) => s.type === currentScanType),
            ),
        ),
      ),
      O.flatMap(A.head),
    )
    if (scan && scan.result) {
      setSelectedStudyScanId(scan.id)
      setSelectedStudyScanImageId(scan.result.highEnergyImage ?? "")
    } else {
      setSelectedStudyScanId("")
      setSelectedStudyScanImageId("")
    }
  }, [currentScanType])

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
              pipe([currentScanType], A.intersection(scanModes), A.isNotEmpty),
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
        if (x && x[0]) {
          const scan = pipe(
            x[0].protocols,
            O.fromNullable,
            O.flatMap(
              A.flatMap(
                (s) => s.scans?.filter((v) => v.type === currentScanType),
              ),
            ),
            O.flatMap(A.head),
          )
          if (scan && scan.result) {
            setSelectedStudyScanId(scan.id)
            setSelectedStudyScanImageId(scan.result.highEnergyImage ?? "")
          }
          setSelectedStudyId(x[0].id)
        }
      })
      .catch((err) => console.log(err.message))
  }, [patientId, currentScanType])

  const setRowClassName = (record: DataType) => {
    return selectedStudyId === record.id ? "selectedRow" : ""
  }

  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        setSelectedStudyId(record.id)
        setStudyListStatus(false)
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
          setSelectedStudyScanId(scan.id)
          setSelectedStudyScanImageId(scan.result.highEnergyImage ?? "")
        } else {
          message.info("暂无图像")
        }
      },
    }
  }

  const columns: ColumnsType<DataType> = [
    {
      title: "检查项目",
      dataIndex: "protocols",
      key: "protocols",
      width: "26%",
      ellipsis: true,
      render: (protocols: StudyProtocolItem[]) => {
        const types = protocols
          .flatMap((v) => (v.scans ? v.scans.flatMap((s) => s.type) : ""))
          .join("")
        const name = match(currentScanType)
          .with(
            "LeftFemurRightFemur",
            () => ProtocolTypeZh["LeftFemurRightFemur"],
          )
          .with(
            "LeftFemurOrthostaticSpine",
            () => ProtocolTypeZh["LeftFemurOrthostaticSpine"],
          )
          .otherwise(() => ProtocolTypeZh[currentScanType as ProtocolType])
        return (
          <div>
            <Tooltip title={name}>
              <div className={csn(style.scanName, "flex a-center")}>
                <div className={style.icon}>
                  {match(types)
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
                    .with("LeftFemurOrthostaticSpine", () => <LeftFemurIcon />)
                    .otherwise(() => (
                      <LeftFemurIcon />
                    ))}
                </div>
                {name}
              </div>
            </Tooltip>
          </div>
        )
      },
    },
    {
      title: "受检时间",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "19%",
      ellipsis: true,
      render: (createdAt) => {
        return (
          <div>
            {createdAt
              ? DateTime.fromISO(createdAt).toFormat("yyyy/LL/dd")
              : "_"}
          </div>
        )
      },
    },
    {
      title: "受检年龄",
      dataIndex: "patientAge",
      key: "patientAge",
      width: "19%",
      ellipsis: true,
      render: (age) => {
        return <div>{age + "Y"}</div>
      },
    },
    {
      title: "身高",
      dataIndex: "patientHight",
      key: "patientHight",
      width: "19%",
      ellipsis: true,
      render: (patientHight) => {
        return <div>{patientHight + "cm"}</div>
      },
    },
    {
      title: "体重",
      dataIndex: "patientWeight",
      key: "patientWeight",
      width: "19%",
      ellipsis: true,
      render: (patientWeight) => {
        return <div>{patientWeight + "kg"}</div>
      },
    },
  ]

  return (
    <div className={style.main}>
      <div
        className={csn(
          style.left,
          showStudyListStatus ? style.show : "",
          studyList.length === 0 ? "hidden" : "",
        )}
      >
        <div className={showStudyListStatus ? "hidden" : ""}>
          <ShowTable
            data={
              studyList.filter((s) => s.id === selectedStudyId)[0] ||
              studyList[0] ||
              null
            }
            scanType={currentScanType}
          />
        </div>
        <div
          className={csn(
            style.tableBox,
            showStudyListStatus ? style.showTable : "",
            "flex ",
          )}
        >
          <div className={csn(style.table)}>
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
            disabled={studyList.length === 1}
            type="text"
            onClick={() => setStudyListStatus(!showStudyListStatus)}
          >
            {!showStudyListStatus ? <DownOutlined /> : <UpOutlined />}
          </Button>
        </div>
      </div>
      <div className={style.image}>
        {selectedStudyScanImageId ? (
          <Viewer
            refreshConcern={0}
            tileId={selectedStudyScanImageId}
            image={image}
            tileAffine={tileAffine}
            tileEnableOptions={{ cornerInfo: true }}
          />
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
const ShowTable: FC<{ data: DataType | null; scanType: string }> = ({
  data,
  scanType,
}) => {
  const types =
    data &&
    data.protocols &&
    data.protocols
      .flatMap((v) => (v.scans ? v.scans.flatMap((s) => s.type) : ""))
      .join("")
  const name = match(scanType)
    .with(
      "LeftFemurRightFemur",
      "RightFemurLeftFemur",
      () => ProtocolTypeZh["LeftFemurRightFemur"],
    )
    .with(
      "LeftFemurOrthostaticSpine",
      "OrthostaticSpineLeftFemur",
      () => ProtocolTypeZh["LeftFemurOrthostaticSpine"],
    )
    .otherwise(() => ProtocolTypeZh[scanType as ProtocolType])
  return (
    <div className={csn(style.select, "flex a-center j-center")}>
      <div className={csn(style.selectItem, "flex a-center ")}>
        <div className={style.icon}>
          {match(types)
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
            .with("AtypicalFemurFracture", () => <AtypicalFemurFractureIcon />)
            .with("LeftFemurOrthostaticSpine", () => <LeftFemurIcon />)
            .otherwise(() => (
              <LeftFemurIcon />
            ))}
        </div>
        {name}
      </div>
      <div className={style.selectItem}>
        {" "}
        {data && data.createdAt
          ? DateTime.fromISO(data.createdAt.toString()).toFormat("yyyy/LL/dd")
          : "_"}
      </div>
      <div className={style.selectItem}>{data?.patientAge}Y</div>
      <div className={style.selectItem}>{data?.patientHight}cm</div>
      <div className={style.selectItem}>{data?.patientWeight}kg</div>
    </div>
  )
}
