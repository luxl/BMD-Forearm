import { DownOutlined, UpOutlined } from "@ant-design/icons"
import { filter as doFilter, F as f$ } from "@api/db-filter"
import { imageApiClient } from "@api/image-api.ts"
import { studyApiClient } from "@api/study-api"
import {
  ImageData,
  ProtocolDetailsAtom,
  ProtocolType,
  ProtocolTypeZh,
  SelectedScanIdAtom,
} from "@atoms/study/protocol-scan-atom"
import { doubleEnergyImageToImageState } from "@features/image/utils"
import { Viewer } from "@features/image/viewer"
import { A, ADR, D, F, O, pipe } from "@mobily/ts-belt"
import {
  StudyItem,
  StudyProtocolItem,
  studyItemSchema,
} from "@schema/study/study-item-schema"
import style from "@styles/features/inspect/follow-up-image.module.scss"
import { Button, Empty, Table, Tooltip, message } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { useAtom } from "jotai"
import { DateTime } from "luxon"
import { unpack } from "msgpackr"
import { FC, useEffect, useMemo, useState } from "react"
import { P, match } from "ts-pattern"
import OrthostaticSpineIcon from "@assets/icons/body-parts/OrthostaticSpine.svg"
import LeftFemurIcon from "@assets/icons/body-parts/LeftFemur.svg"
import RightFemurIcon from "@assets/icons/body-parts/RightFemur.svg"
import AtypicalFemurFractureIcon from "@assets/icons/body-parts/AtypicalFemurFracture.svg"
import BiFemurIcon from "@assets/icons/body-parts/BiFemur.svg"
import ForearmIcon from "@assets/icons/body-parts/Forearm.svg"
import FullBodyIcon from "@assets/icons/body-parts/FullBody.svg"
import HandIcon from "@assets/icons/body-parts/Hand.svg"
import RightHandIcon from "@assets/icons/body-parts/RightHand.svg"
import LateralSpineIcon from "@assets/icons/body-parts/LateralSpine.svg"
import OrthopedicHipIcon from "@assets/icons/body-parts/OrthopedicHip.svg"
import RightOrthopedicHipIcon from "@assets/icons/body-parts/RightOrthopedicHip.svg"
import OrthopedicKneeIcon from "@assets/icons/body-parts/OrthopedicKnee.svg"
import RightOrthopedicKneeIcon from "@assets/icons/body-parts/RightOrthopedicKnee.svg"
import SmallAnimalIcon from "@assets/icons/body-parts/SmallAnimal.svg"
import { ImageState } from "@features/image/base"

type DataType = { key: string } & StudyItem
type ScanQueueItem = {
  scanId: string
  type: string
}

export const FollowUpImage: FC<{ patientId: string; studyId: string }> = ({
  patientId,
  studyId,
}) => {
  const [protocolDetails, setProtocolDetails] = useAtom(ProtocolDetailsAtom)
  const [selectedScanId, setSelectedScanId] = useAtom(SelectedScanIdAtom)
  const [showStudyListStatus, setStudyListStatus] = useState(false)
  const [studyList, setStudyList] = useState<DataType[]>([])
  const [selectedStudyId, setSelectedStudyId] = useState("")
  const [selectedStudyScanImageId, setSelectedStudyScanImageId] = useState("")
  const [selectedStudyScanId, setSelectedStudyScanId] = useState(
    O.makeNone<string>(),
  )
  const [scanTypes, setScanTypes] = useState<string>("")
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
              setImages((prev) =>
                pipe(
                  prev,
                  D.set<ImageData, string, ImageState>(scanId, t.bmd),
                  D.set<ImageData, string, ImageState>(
                    scanId + "composition",
                    t.composition,
                  ),
                ),
              )
            } catch (e) {
              console.error("parse double energy failed", e)
            }
          })
          .catch((e) => console.error("get image failed", e))
      }, F.ignore),
    )
  }, [selectedStudyScanImageId, selectedStudyScanId, images])

  const scanItems = useMemo(() => {
    return match(protocolDetails)
      .with(ADR.CompleteOk(P.select()), (p) => {
        return pipe(
          p.scans,
          A.filter((s) => s.scan.id === selectedScanId),
          A.map((s) => ({
            scanId: s.scan.id,
            type: s.scan.scanType,
          })),
          A.head,
        )
      })
      .with(ADR.CompleteError(P.select()), (e) => {
        return D.makeEmpty<ScanQueueItem>()
      })
      .otherwise(() => D.makeEmpty<ScanQueueItem>())
  }, [protocolDetails, selectedScanId])

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } })
    }
    getStudyItem()
      .then((data) => {
        const scanTypes = pipe(
          data.protocols,
          O.fromNullable,
          O.flatMap((s) =>
            s.flatMap((v) => v.scans?.filter((a) => a.id === selectedScanId)),
          ),
          O.flatMap(A.head),
          O.flatMap((s) => s?.type),
          O.getWithDefault(""),
          F.toMutable,
        )
        setScanTypes(scanTypes)
      })
      .catch((err) => console.log(err.message))
  }, [studyId, selectedScanId])

  useEffect(() => {
    const getStudyList = async () => {
      const data = doFilter(studyItemSchema)
        .Where((study, $) =>
          patientId ? $(study.patientId, "==", patientId) : $(f$.true),
        )
        .Where((study, $) =>
          studyId ? $(study.id, "!=", studyId) : $(f$.true),
        )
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
              pipe([scanTypes], A.intersection(scanModes), A.isNotEmpty),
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
  }, [patientId, scanTypes])

  useEffect(() => {
    if (studyList[0]) {
      setSelectedStudyId(studyList[0].id)
      const scan = pipe(
        studyList[0].protocols,
        O.fromNullable,
        O.flatMap((v) =>
          v.flatMap((s) => s.scans?.filter((v) => v.type === scanItems?.type)),
        ),
        (s) =>
          s
            ? {
                id: s[0]?.id,
                imageId: s[0]?.result?.highEnergyImage,
              }
            : null,
      )
      if (scan) {
        if (scan.imageId) {
          setSelectedStudyScanImageId(scan.imageId)
        }
        setSelectedStudyScanId(scan.id)
      }
    }
  }, [studyList, scanItems, selectedScanId])

  const setRowClassName = (record: DataType) => {
    return selectedStudyId === record.id ? "selectedRow" : ""
  }

  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        setSelectedStudyId(record.id)
        if (scanItems && scanItems && scanItems.type) {
          const scan = record.protocols?.flatMap(
            (s) => s.scans?.filter((v) => v.type === scanItems.type),
          )
          if (scan && scan[0] && scan[0].result?.highEnergyImage) {
            setSelectedStudyScanImageId(scan[0].result.highEnergyImage)
            setSelectedStudyScanId(scan[0].id)
          } else {
            setSelectedStudyScanImageId("")
            message.info("该检查暂无图像")
          }
        }
        setStudyListStatus(false)
      },
    }
  }

  useEffect(() => {
    const scanList = pipe(
      studyList,
      O.fromNullable,
      O.flatMap((s) => s.filter((v) => v.id === selectedStudyId)),
      O.flatMap((s) =>
        s.flatMap((v) => v.protocols?.flatMap((scans) => scans.scans)),
      ),
    )
    const imageId = pipe(
      scanList,
      O.fromNullable,
      O.flatMap((s) => s.filter((v) => (v ? v.type === scanItems?.type : ""))),
      (s) => s?.flatMap((v) => v?.result?.highEnergyImage),
      (s) => (s ? s[0] : null),
    )
    const scanId = pipe(
      scanList,
      O.fromNullable,
      O.flatMap((s) => s.filter((v) => (v ? v.type === scanItems?.type : ""))),
      (s) => s?.flatMap((v) => v?.id),
      (s) => (s ? s[0] : null),
    )
    if (imageId) {
      setSelectedStudyScanImageId(imageId)
      setSelectedStudyScanId(scanId)
    } else {
      setSelectedStudyScanImageId("")
    }
  }, [selectedScanId])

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
        const name = ProtocolTypeZh[scanItems?.type as ProtocolType]
        return (
          <div>
            <Tooltip title={name}>
              <div className={csn(style.scanName, "flex a-center")}>
                <div className={style.icon}>
                  {match(types)
                    .with(
                      P.when((s) => s.includes("LeftFemur")),
                      () => <LeftFemurIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("RightFemur")),
                      () => <RightFemurIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("LateralSpine")),
                      () => <LateralSpineIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("FullBody")),
                      () => <FullBodyIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("SmallAnimal")),
                      () => <SmallAnimalIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("LeftForearm")),
                      () => <ForearmIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("RightForearm")),
                      () => <ForearmIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("LeftHand")),
                      () => <HandIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("RightHand")),
                      () => <RightHandIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("LeftOrthopedicHip")),
                      () => <OrthopedicHipIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("RightOrthopedicHip")),
                      () => <RightOrthopedicHipIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("LeftOrthopedicKnee")),
                      () => <OrthopedicKneeIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("RightOrthopedicKnee")),
                      () => <RightOrthopedicKneeIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("OrthostaticSpine")),
                      () => <OrthostaticSpineIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("AtypicalFemurFracture")),
                      () => <AtypicalFemurFractureIcon />,
                    )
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
      dataIndex: "patientHeight",
      key: "patientHeight",
      width: "19%",
      ellipsis: true,
      render: (patientHeight) => {
        return <div>{patientHeight + "cm"}</div>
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
      <div className={style.theme}>随访影像</div>
      <div className={style.content}>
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
              scanType={scanTypes}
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
                size="middle"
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
          <div
            style={{ display: selectedStudyScanImageId ? "" : "none" }}
            className={style.imageBox}
          >
            <Viewer
              refreshConcern={0}
              tileId={selectedStudyScanImageId}
              image={image}
              tileAffine={tileAffine}
              tileEnableOptions={{ cornerInfo: true }}
            />
          </div>
          <Empty
            style={{ display: selectedStudyScanImageId ? "none" : "" }}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          ></Empty>
        </div>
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
  const name = ProtocolTypeZh[scanType as ProtocolType]
  return (
    <div className={csn(style.select, "flex a-center j-center")}>
      <div className={csn(style.selectItem, "flex a-center ")}>
        <div className={style.icon}>
          {match(types)
            .with(
              P.when((s) => s && s.includes("LeftFemur")),
              () => <LeftFemurIcon />,
            )
            .with(
              P.when((s) => s && s.includes("RightFemur")),
              () => <RightFemurIcon />,
            )
            .with(
              P.when((s) => s && s.includes("LateralSpine")),
              () => <LateralSpineIcon />,
            )
            .with(
              P.when((s) => s && s.includes("LeftOrthopedicKnee")),
              () => <OrthopedicKneeIcon />,
            )
            .with(
              P.when((s) => s && s.includes("RightOrthopedicKnee")),
              () => <RightOrthopedicKneeIcon />,
            )
            .with(
              P.when((s) => s && s.includes("FullBody")),
              () => <FullBodyIcon />,
            )
            .with(
              P.when((s) => s && s.includes("SmallAnimal")),
              () => <SmallAnimalIcon />,
            )
            .with(
              P.when((s) => s && s.includes("LeftForearm")),
              () => <ForearmIcon />,
            )
            .with(
              P.when((s) => s && s.includes("RightForearm")),
              () => <ForearmIcon />,
            )
            .with(
              P.when((s) => s && s.includes("LeftHand")),
              () => <HandIcon />,
            )
            .with(
              P.when((s) => s && s.includes("RightHand")),
              () => <RightHandIcon />,
            )
            .with(
              P.when((s) => s && s.includes("LeftOrthopedicHip")),
              () => <OrthopedicHipIcon />,
            )
            .with(
              P.when((s) => s && s.includes("RightOrthopedicHip")),
              () => <RightOrthopedicHipIcon />,
            )
            .with(
              P.when((s) => s && s.includes("OrthostaticSpine")),
              () => <OrthostaticSpineIcon />,
            )
            .with(
              P.when((s) => s && s.includes("AtypicalFemurFracture")),
              () => <AtypicalFemurFractureIcon />,
            )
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
      <div className={style.selectItem}>{data?.patientHeight}cm</div>
      <div className={style.selectItem}>{data?.patientWeight}kg</div>
    </div>
  )
}
