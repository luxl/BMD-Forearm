import { DownOutlined, UpOutlined } from "@ant-design/icons"
import { analysisApiClient } from "@api/analysis-api"
import { filter as doFilter, F as f$ } from "@api/db-filter"
import { imageApiClient } from "@api/image-api"
import { studyApiClient } from "@api/study-api"
import AtypicalFemurFractureIcon from "@assets/icons/body-parts/AtypicalFemurFracture.svg"
import ForearmIcon from "@assets/icons/body-parts/Forearm.svg"
import FullBodyIcon from "@assets/icons/body-parts/FullBody.svg"
import HandIcon from "@assets/icons/body-parts/Hand.svg"
import RightHandIcon from "@assets/icons/body-parts/RightHand.svg"
import LateralSpineIcon from "@assets/icons/body-parts/LateralSpine.svg"
import LeftFemurIcon from "@assets/icons/body-parts/LeftFemur.svg"
import OrthopedicHipIcon from "@assets/icons/body-parts/OrthopedicHip.svg"
import RightOrthopedicHipIcon from "@assets/icons/body-parts/RightOrthopedicHip.svg"
import OrthopedicKneeIcon from "@assets/icons/body-parts/OrthopedicKnee.svg"
import RightOrthopedicKneeIcon from "@assets/icons/body-parts/RightOrthopedicKnee.svg"
import OrthostaticSpineIcon from "@assets/icons/body-parts/OrthostaticSpine.svg"
import RightFemurIcon from "@assets/icons/body-parts/RightFemur.svg"
import SmallAnimalIcon from "@assets/icons/body-parts/SmallAnimal.svg"
import {
  CurrentAnalysisScanTypeAtom,
  HistorySelectedStudyScanIdAtom,
  MaskAtom,
  RoiAtom,
  ValueState,
} from "@atoms/analysis/analysis-atom"
import {
  ImageData,
  ProtocolType,
  ProtocolTypeZh,
} from "@atoms/study/protocol-scan-atom"
import { ImageState } from "@features/image/base"
import { doubleEnergyImageToImageState } from "@features/image/utils"
import { Viewer } from "@features/image/viewer"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import { ImageMask, ImageRoi } from "@schema/analysis/analysis-roi-schema"
import {
  StudyItem,
  StudyProtocolItem,
  studyItemSchema,
} from "@schema/study/study-item-schema"
import style from "@styles/features/analysis/history-images.module.scss"
import { Button, Empty, Table, Tooltip, message } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { atom, useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { unpack } from "msgpackr"
import { FC, useEffect, useMemo, useState } from "react"
import { from } from "rxjs"
import { P, match } from "ts-pattern"

type DataType = { key: string } & StudyItem

export const HistoryImages: FC<{ studyId: string }> = ({ studyId }) => {
  const [showStudyListStatus, setStudyListStatus] = useState(false)
  const [studyList, setStudyList] = useState<DataType[]>([])
  const [scanTypes, setScanTypes] = useState<string[]>([])
  const [patientId, setPatientId] = useState("")
  const currentScanType = useAtomValue(CurrentAnalysisScanTypeAtom) //当前选中类型
  const [selectedStudyId, setSelectedStudyId] = useState("") //选中历史studyId
  const [selectedStudyScanId, setSelectedStudyScanId] = useAtom(
    HistorySelectedStudyScanIdAtom,
  ) //选中历史studyId中选中类型的scanId
  const [selectedStudyScanImageId, setSelectedStudyScanImageId] = useState("") //选中历史studyId中选中类型的iamgeId

  const CurrentRoiAtom = useMemo(
    () =>
      atom(
        (get) => {
          return pipe(get(RoiAtom), D.get(selectedStudyScanId))
        },
        (
          get,
          set,
          data: (
            prev:
              | { ImageRoi: ImageRoi; EditState: ValueState }
              | undefined
              | null,
          ) =>
            | {
                ImageRoi: ImageRoi
                EditState: ValueState
              }
            | undefined
            | null,
        ) => {
          const id = selectedStudyScanId
          const v = get(CurrentRoiAtom)
          set(RoiAtom, (r) => pipe(r, D.set(id, data(v))))
        },
      ),
    [selectedStudyScanId],
  )

  const CurrentMaskAtom = useMemo(
    () =>
      atom(
        (get) => {
          return pipe(get(MaskAtom), D.get(selectedStudyScanId))
        },
        (get, set, maskData: ImageMask) => {
          const newMask = {
            ImageMask: maskData,
            EditState: "init",
          }
          set(MaskAtom, (p) => pipe(p, D.set(selectedStudyScanId, newMask)))
        },
      ),
    [selectedStudyScanId],
  )

  const [currentRoi, setCurrentRoi] = useAtom(CurrentRoiAtom)
  const [currentMask, setCurrentMask] = useAtom(CurrentMaskAtom)

  useEffect(() => {
    if (currentRoi || currentMask) {
    } else {
      const getStatus = async () => {
        return await analysisApiClient.getStatus({
          responseType: "arraybuffer",
          params: { scanId: selectedStudyScanId },
        })
      }
      if (selectedStudyScanId !== "") {
        console.log("102", selectedStudyScanId)
        getStatus()
          .then((s) => {
            console.log("ssss", s)
            match(s).with({ Kind: "full-ays-ok" }, (a) => {
              if (a.ImageRoi) {
                setCurrentRoi((d) => ({
                  ImageRoi: a.ImageRoi!,
                  EditState: "init",
                }))
              }
              if (a.ImageMask) {
                setCurrentMask(a.ImageMask)
              }
            })
          })
          .catch((e) => {
            console.error(e)
          })
      }
    }
  }, [currentRoi, currentMask, selectedStudyScanId])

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
        const name = ProtocolTypeZh[currentScanType as ProtocolType]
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
                      P.when((s) => s.includes("LeftOrthopedicKnee")),
                      () => <OrthopedicKneeIcon />,
                    )
                    .with(
                      P.when((s) => s.includes("RightOrthopedicKnee")),
                      () => <RightOrthopedicKneeIcon />,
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
            tileId={selectedStudyScanId}
            image={image}
            tileAffine={tileAffine}
            tileEnableOptions={{
              cornerInfo: true,
              showMask: true,
              showRoi: true,
            }}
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
              P.when((s) => s && s.includes("OrthopedicHip")),
              () => <OrthopedicHipIcon />,
            )
            .with(
              P.when((s) => s && s.includes("LeftOrthopedicHip")),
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
