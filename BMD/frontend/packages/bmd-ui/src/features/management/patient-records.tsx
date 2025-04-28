import { QuestionCircleOutlined } from "@ant-design/icons"
import { filter as doFilter, F as f$ } from "@api/db-filter"
import { forearmQaApiClient } from "@api/forearm-qa-api"
import { studyApiClient } from "@api/study-api"
import AtypicalFemurFractureIcon from "@assets/icons/body-parts/AtypicalFemurFracture.svg"
import ForearmIcon from "@assets/icons/body-parts/Forearm.svg"
import FullBodyIcon from "@assets/icons/body-parts/FullBody.svg"
import HandIcon from "@assets/icons/body-parts/Hand.svg"
import LateralSpineIcon from "@assets/icons/body-parts/LateralSpine.svg"
import LeftFemurIcon from "@assets/icons/body-parts/LeftFemur.svg"
import OrthopedicHipIcon from "@assets/icons/body-parts/OrthopedicHip.svg"
import OrthopedicKneeIcon from "@assets/icons/body-parts/OrthopedicKnee.svg"
import OrthostaticSpineIcon from "@assets/icons/body-parts/OrthostaticSpine.svg"
import RightFemurIcon from "@assets/icons/body-parts/RightFemur.svg"
import RightHandIcon from "@assets/icons/body-parts/RightHand.svg"
import RightOrthopedicHipIcon from "@assets/icons/body-parts/RightOrthopedicHip.svg"
import RightOrthopedicKneeIcon from "@assets/icons/body-parts/RightOrthopedicKnee.svg"
import SmallAnimalIcon from "@assets/icons/body-parts/SmallAnimal.svg"
import {
  ActivationStatusAtom,
  ExecuteQaDateAtom,
  IsAdminAtom,
} from "@atoms/maintenance/maintenance-atom"
import {
  RefreshAtom,
  SelectedPatientStudyAtom,
} from "@atoms/patient/patient-atom"
import { RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms"
import { SelectedStudyPageAtom } from "@atoms/study/patient-study-page-atom"
import { IsResetCheckAtom } from "@atoms/study/protocol-scan-atom"
import { QaFunctionsSettings } from "@atoms/system/system-atom"
import { useActivationWithDefaultFail } from "@features/activation/activation-hook.ts"
import { ScanStepItem, StepLine } from "@features/inspect/scan-queue"
import { StudyInformation } from "@features/inspect/study-information"
import { A, F, O, pipe } from "@mobily/ts-belt"
import {
  StudyItem,
  StudyProtocolItem,
  studyItemSchema,
} from "@schema/study/study-item-schema"
import style from "@styles/features/management/patient-records.module.scss"
import {
  Button,
  Modal,
  Popconfirm,
  Select,
  Table,
  Tooltip,
  message,
} from "antd"
import { ColumnsType } from "antd/es/table"
import { PaginationProps } from "antd/lib/pagination"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai/react"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { P, match } from "ts-pattern"
import { useDebounceCallback } from "usehooks-ts"
import { useLocation } from "wouter"
import { PatientChange } from "./patient-change"

type DataType = StudyItem & {
  key: string
}

export const PatientRecords: FC<{}> = () => {
  const [location, setLocation] = useLocation()
  const [selectedPatientIds, setSelectedPatientIds] = useAtom(
    SelectedPatientStudyAtom,
  )
  const [data, setData] = useState<DataType[]>([])
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useAtom(SelectedStudyPageAtom)
  const [totalPage, setTotalPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [openDetail, setOpenDetail] = useState(false)
  const [studyIds, setStudyIds] = useState({ studyId: "", protocolId: "" })
  const refresh = useAtomValue(RefreshImageManagementPageAtom)
  const activationStatus = useAtomValue(ActivationStatusAtom)
  const isAdmin = useAtomValue(IsAdminAtom)
  const [isChangePatient, setChangePatient] = useState(false)
  const [loading, setLoading] = useState(false)
  const [executeQaDate, setExecuteQaDate] = useAtom(ExecuteQaDateAtom)
  const activateStatusHandler = useActivationWithDefaultFail()
  const [functionSettings] = useAtom(QaFunctionsSettings)
  const [isResetCheck, setIsResetCheck] = useAtom(IsResetCheckAtom)
  const patientRefresh = useAtomValue(RefreshAtom)

  const getStudyList = async (page = 1, size = 10) => {
    if (selectedPatientIds && selectedPatientIds.patient_id) {
      const id = selectedPatientIds.patient_id
      const data = doFilter(studyItemSchema)
        .Where((study, $) => (id ? $(study.patientId, "==", id) : $(f$.true)))
        .Done({
          PageSize: size,
          PageIndex: page,
        })
      setLoading(true)
      return await studyApiClient.getStudyList(data, {
        queries: { containScanResult: false },
      })
    } else {
      return { totalPage: 1, totalCount: 0, value: [] }
    }
  }

  useEffect(() => {
    if (isResetCheck) {
      setChangePatient(true)
    }
  }, [isResetCheck])

  useEffect(() => {
    getStudyList(currentPage, 10)
      .then((data) => {
        const x = pipe(
          data.value,
          A.map((s) => {
            return {
              key: s.id,
              ...s,
            }
          }),
          F.toMutable,
        )
        setData(x)
        setTotalCount(data.totalCount)
        setTotalPage(data.totalPage)
        setLoading(false)
      })
      .catch((err) => {
        console.log(err.message)
      })
  }, [selectedPatientIds?.patient_id, refresh, patientRefresh])

  useEffect(() => {
    const getQa = async () => {
      return await forearmQaApiClient.getLastResultQA()
    }
    getQa()
      .then((data) => {
        data && data.result.endDate && setExecuteQaDate(data.result.endDate)
      })
      .catch((err) => console.log(err))
  }, [])

  const setRowClassName = (record: DataType) => {
    return selectedPatientIds?.study_id === record.id ? "selectedRow" : ""
  }

  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        let select = selectedPatientIds
        if (select) {
          select.study_id = record.id
          if (record.protocols && record.protocols[0]) {
            select.protocol_id = record.protocols[0].protocolId
            select.isAnalysed = record.isAnalysed
          }
        }
        setSelectedPatientIds(Object.assign({}, select))
      },
      onDoubleClick: () => {
        setOpenDetail(true)
        setStudyIds({
          studyId: record.id,
          protocolId: record.protocols
            ? record.protocols[0]?.protocolId || ""
            : "",
        })
      },
    }
  }
  const pageChange: PaginationProps["onChange"] = (page, pageSize) => {
    setCurrentPage(page)
    setPageSize(pageSize)
    getStudyList(page, pageSize)
      .then((data) => {
        const x = pipe(
          data.value,
          A.map((s) => {
            return {
              key: s.id,
              ...s,
            }
          }),
          F.toMutable,
        )
        setData(x)
        setTotalPage(data.totalPage)
        setLoading(false)
      })
      .catch((err) => console.log(err.message))
  }
  const columns: ColumnsType<DataType> = [
    {
      title: "检查项目",
      dataIndex: "protocols",
      key: "protocols",
      width: "25.5%",
      render: (protocols: StudyProtocolItem[]) => {
        const types = protocols
          .flatMap((v) => (v.scans ? v.scans.flatMap((s) => s.type) : ""))
          .join("")
        const name = protocols.flatMap((s) => s.protocolName)
        return (
          <div className={csn(style.checks)}>
            <Tooltip title={name} placement="topLeft">
              <div className={csn(style.check, "flex a-center")}>
                <div className={csn(style.icon, "flex a-center")}>
                  {match(types)
                    .with(P.string.includes("LeftFemur"), () => (
                      <LeftFemurIcon />
                    ))
                    .with(P.string.includes("RightFemur"), () => (
                      <RightFemurIcon />
                    ))
                    .with(P.string.includes("LateralSpine"), () => (
                      <LateralSpineIcon />
                    ))
                    .with(P.string.includes("LeftOrthopedicKnee"), () => (
                      <OrthopedicKneeIcon />
                    ))
                    .with(P.string.includes("RightOrthopedicKnee"), () => (
                      <RightOrthopedicKneeIcon />
                    ))
                    .with(P.string.includes("FullBody"), () => <FullBodyIcon />)
                    .with(P.string.includes("SmallAnimal"), () => (
                      <SmallAnimalIcon />
                    ))
                    .with(P.string.includes("LeftRightForearm"), () => (
                      <ForearmIcon />
                    ))
                    .with(P.string.includes("LeftForearm"), () => (
                      <ForearmIcon />
                    ))
                    .with(P.string.includes("RightForearm"), () => (
                      <ForearmIcon />
                    ))
                    .with(P.string.includes("LeftHand"), () => <HandIcon />)
                    .with(P.string.includes("RightHand"), () => (
                      <RightHandIcon />
                    ))
                    .with(P.string.includes("LeftOrthopedicHip"), () => (
                      <OrthopedicHipIcon />
                    ))
                    .with(P.string.includes("RightOrthopedicHip"), () => (
                      <RightOrthopedicHipIcon />
                    ))
                    .with(P.string.includes("OrthostaticSpine"), () => (
                      <OrthostaticSpineIcon />
                    ))
                    .with(P.string.includes("WaterModel"), () => (
                      <OrthostaticSpineIcon />
                    ))
                    .with(P.string.includes("AtypicalFemurFracture"), () => (
                      <AtypicalFemurFractureIcon />
                    ))
                    .otherwise(() => (
                      <LeftFemurIcon />
                    ))}
                </div>
                <div className="ellipsis" style={{ width: "100%" }}>
                  {name || "暂无"}
                </div>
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
      width: "23%",
      render: (createdAt) => {
        return (
          <div>
            {DateTime.fromISO(createdAt).toFormat("yyyy/LL/dd HH:mm:ss")}
          </div>
        )
      },
    },
    {
      title: "受检年龄",
      dataIndex: "patientAge",
      key: "patientAge",
      width: "11.4%",
      render: (age) => {
        return <div>{age + "Y"}</div>
      },
    },
    {
      title: "身高",
      dataIndex: "patientHeight",
      key: "patientHeight",
      width: "11.5%",
      render: (patientHeight) => {
        return (
          <div>{patientHeight ? patientHeight.toFixed(1) + " cm" : " - "}</div>
        )
      },
    },
    {
      title: "体重",
      dataIndex: "patientWeight",
      key: "patientWeight",
      width: "11.5%",
      render: (patientWeight) => {
        return (
          <div>{patientWeight ? patientWeight.toFixed(1) + " kg" : " - "}</div>
        )
      },
    },
    {
      title: "操作",
      key: "control",
      width: "16%",
      render: (_, record) => {
        return (
          <div>
            <Button
              style={{ width: "45%" }}
              type="link"
              size="large"
              onClick={() => {
                setOpenDetail(true)
                setStudyIds({
                  studyId: record.id,
                  protocolId: record.protocols
                    ? record.protocols[0]?.protocolId || ""
                    : "",
                })
              }}
            >
              详情
            </Button>
            <Popconfirm
              title={"确认删除该检查吗？"}
              okText="确认"
              onConfirm={async () => {
                try {
                  await studyApiClient.deleteStudy(undefined, {
                    params: { id: record.id },
                  })
                  message.success("删除成功")
                  let select = selectedPatientIds
                  if (select) {
                    select.study_id = null
                    select.isAnalysed = false
                  }
                  if (data.length === 1) {
                    setCurrentPage(1)
                  }
                  setSelectedPatientIds(Object.assign({}, select))
                  let page = data.length === 1 ? 1 : currentPage
                  getStudyList(page, 10)
                    .then((data) => {
                      setCurrentPage(page)
                      const x = pipe(
                        data.value,
                        A.map((s) => {
                          return {
                            key: s.id,
                            ...s,
                          }
                        }),
                        F.toMutable,
                      )
                      setData(x)
                      setTotalCount(data.totalCount)
                      setTotalPage(data.totalPage)
                      setLoading(false)
                    })
                    .catch((err) => {
                      console.log(err.message)
                    })
                } catch (err: any) {
                  message.error("删除失败")
                }
              }}
              cancelText="取消"
            >
              <Button type="link" size="large" style={{ width: "45%" }}>
                删除
              </Button>
            </Popconfirm>
          </div>
        )
      },
    },
  ]
  const stepList = useMemo(() => {
    return pipe(
      data,
      O.fromNullable,
      O.flatMap((s) =>
        s.flatMap(
          (v) =>
            v.protocols?.filter((s) => s.protocolId === studyIds.protocolId),
        ),
      ),
      O.flatMap((v) =>
        v.flatMap(
          (s) =>
            s?.scans?.flatMap((scan) => ({
              id: scan.id,
              title: scan.name + "",
              type: scan.type,
              status: "created" as "success" | "pending" | "created",
              isLine: true,
              isCurrent: false,
            })),
        ),
      ),
      O.getWithDefault([] as any),
      A.deepFlat,
      F.toMutable,
    )
  }, [studyIds.protocolId])

  const btnList: {
    label: string
    need: "studyId" | "patientId"
    url: string
  }[] = useMemo(
    () => [
      {
        label: "新建检查",
        need: "patientId",
        url: "/inspect",
      },
      {
        label: "查看分析",
        need: "studyId",
        url: "/analysis",
      },
      {
        label: "创建报告",
        need: "studyId",
        url: "/report",
      },
      {
        label: "导出文件",
        need: "studyId",
        url: "/export",
      },
    ],
    [selectedPatientIds],
  )

  const onInspect = (url: string) => {
    const path = url + "/create-patient/" + selectedPatientIds?.patient_id
    const f = () => {
      if (!executeQaDate || DateTime.now().diff(executeQaDate, "day").days > 1)
        return Modal.confirm({
          width: 560,
          footer: null,
          className: style.qaBox,
          centered: true,
          icon: <></>,
          content: (
            <div className={csn(style.qa, "flex a-center j-center column")}>
              <QuestionCircleOutlined className={style.icon} />
              <div className={style.title}>进行检查前，请进行每日校准</div>
              <div className={csn(style.btns, "flex a-center")}>
                <Button
                  className={csn(
                    style.btn,
                    functionSettings.functionalSettings.enforceQaDaily
                      ? style.primary
                      : style.default,
                  )}
                  type="default"
                  onClick={() => {
                    Modal.destroyAll()
                    setLocation("/control")
                  }}
                >
                  前往校准
                </Button>
                {functionSettings.functionalSettings.enforceQaDaily ? (
                  ""
                ) : (
                  <Button
                    className={style.btn}
                    type="primary"
                    onClick={() => {
                      Modal.destroyAll()
                      setChangePatient(true)
                    }}
                  >
                    继续检查
                  </Button>
                )}
              </div>
            </div>
          ),
        })
      setChangePatient(true)
    }
    activateStatusHandler((s) => f()).catch(console.error)
  }

  const onInspectDebounced = useDebounceCallback(onInspect, 300)

  const onExport = () => {
    const studyId = selectedPatientIds?.study_id
    if (!studyId) return
    const path = "/api/Dicom/study/" + studyId
    fetch(path)
      .then((data) => {
        return data.blob()
      })
      .then(async (b) => {
        const fileHandles = await window.showSaveFilePicker({
          suggestedName: "study-dicom-" + studyId + ".zip",
          types: [
            {
              description: "study dicom file",
              accept: {
                "application/zip": [".zip"],
              },
            },
          ],
          excludeAcceptAllOption: true,
        })
        const writable = await fileHandles.createWritable()
        await writable.write(b)
        await writable.close()
      })
  }
  const onExportDebounced = useDebounceCallback(onExport, 300)

  return (
    <div className={style.main}>
      <div className={csn(style.theme, "flex a-center j-between ")}>
        <div className={style.title}>检查记录</div>
        <div className={csn(style.btns, "flex a-center")}>
          {btnList.map((v, i) => {
            return (
              <Button
                className={style.btn}
                key={i}
                size="large"
                disabled={match(v.need === "patientId")
                  .with(
                    true,
                    () => selectedPatientIds?.patient_id === undefined,
                  )
                  .otherwise(() => {
                    return match(v.url)
                      .with("/analysis", () =>
                        selectedPatientIds &&
                        selectedPatientIds?.study_id &&
                        selectedPatientIds?.protocol_id
                          ? false
                          : true,
                      )
                      .with("/report", () =>
                        selectedPatientIds &&
                        selectedPatientIds?.study_id &&
                        selectedPatientIds?.isAnalysed === true
                          ? false
                          : true,
                      )
                      .with("/export", () =>
                        selectedPatientIds && selectedPatientIds?.study_id
                          ? false
                          : true,
                      )
                      .otherwise(() => false)
                  })}
                onClick={() => {
                  if (v.url) {
                    match(v.url)
                      .with("/inspect", () => onInspectDebounced(v.url))
                      .with("/analysis", () => {
                        const path =
                          v.url +
                          "/patient/" +
                          selectedPatientIds?.patient_id +
                          "/study/" +
                          selectedPatientIds?.study_id +
                          "/protocol/" +
                          selectedPatientIds?.protocol_id
                        setLocation(path)
                      })
                      .with("/export", () => onExportDebounced())
                      .otherwise(() => {
                        const path = v.url + "/" + selectedPatientIds?.study_id
                        setLocation(path)
                      })
                  }
                }}
              >
                {v.label}
              </Button>
            )
          })}
        </div>
      </div>
      {selectedPatientIds?.patient_id && (
        <PatientChange
          id={selectedPatientIds.patient_id}
          open={isChangePatient}
          setOpen={setChangePatient}
          setChangeId={() => {}}
          type="add-inspect"
        />
      )}
      <div className={style.table}>
        <Table
          className={style.tableBox}
          columns={columns}
          dataSource={data}
          size="middle"
          loading={loading}
          scroll={{ y: "calc(100vh - 420px)" }}
          onRow={onClickRow}
          rowClassName={setRowClassName}
          pagination={{
            position: ["bottomRight"],
            size: "default",
            total: totalPage * pageSize,
            current: currentPage,
            pageSize: pageSize,
            showTotal: (total, range) => `共 ${totalCount} 项数据`,
            showSizeChanger: true,
            showQuickJumper: false,
            onChange: pageChange,
            selectComponentClass: (props) => (
              <Select
                style={{ width: "80px" }}
                {...props}
                suffixIcon={
                  <div style={{ fontSize: "14px", color: "#333" }}>条/页</div>
                }
                getPopupContainer={(trigger) => trigger.parentNode}
                options={[
                  { label: "10 条/页", value: 10 },
                  { label: "20 条/页", value: 20 },
                  { label: "50 条/页", value: 50 },
                  { label: "100 条/页", value: 100 },
                ]}
              />
            ),
          }}
        />
      </div>
      <Modal
        className={"study-detail"}
        width={"47.2rem"}
        title={"详情"}
        open={openDetail}
        centered
        onOk={() => setOpenDetail(false)}
        onCancel={() => setOpenDetail(false)}
        maskClosable={true}
        footer={null}
      >
        <StudyInformation studyId={studyIds.studyId} closeSpin={() => {}} />
        <div className={style.scan}>
          <div className={style.theme}>扫描队列</div>
          <div className={style.dateLine}>
            <StepLine
              stepList={stepList as ScanStepItem[]}
              isShowStatus={false}
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
