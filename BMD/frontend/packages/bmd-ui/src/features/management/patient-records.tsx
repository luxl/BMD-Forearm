import { filter as doFilter, F as f$ } from "@api/db-filter"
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
  IsAdminAtom,
} from "@atoms/maintenance/maintenance-atom"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom"
import { RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms"
import { ScanStepItem, StepLine } from "@features/inspect/scan-queue"
import { StudyInformation } from "@features/inspect/study-information"
import { A, F, O, pipe } from "@mobily/ts-belt"
import { ActivationStateEnumMap } from "@schema/maintenance/maintenance-schema"
import {
  StudyItem,
  StudyProtocolItem,
  studyItemSchema,
} from "@schema/study/study-item-schema"
import style from "@styles/features/management/patient-records.module.scss"
import { Button, Modal, Popconfirm, Table, Tooltip, message } from "antd"
import { ColumnsType } from "antd/es/table"
import { PaginationProps } from "antd/lib/pagination"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai/react"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { P, match } from "ts-pattern"
import { useLocation } from "wouter"
import { v4 as uuidv4 } from "uuid"
import { ProtocolTemplateIdMap } from "@atoms/study/protocol-scan-atom"
import { OperatorAtom } from "@atoms/user-atom"
import { protocolApiClient } from "@api/protocol-api"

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
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPage, setTotalPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [openDetail, setOpenDetail] = useState(false)
  const [studyIds, setStudyIds] = useState({ studyId: "", protocolId: "" })
  const refresh = useAtomValue(RefreshImageManagementPageAtom)
  const [operator, setOperator] = useAtom(OperatorAtom)
  const activationStatus = useAtomValue(ActivationStatusAtom)
  const isAdmin = useAtomValue(IsAdminAtom)

  const getStudyList = async (page = 1, size = 10) => {
    message.loading({
      key: "study-loading",
      content: "加载检查记录中",
      duration: 0,
    })
    if (selectedPatientIds && selectedPatientIds.patient_id) {
      const id = selectedPatientIds.patient_id
      const data = doFilter(studyItemSchema)
        .Where((study, $) => (id ? $(study.patientId, "==", id) : $(f$.true)))
        .Done({
          PageSize: size,
          PageIndex: page,
        })
      return await studyApiClient.getStudyList(data, {
        queries: { containScanResult: false },
      })
    } else {
      return { totalPage: 1, totalCount: 0, value: [] }
    }
  }

  useEffect(() => {
    getStudyList(1, 10)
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
        message.destroy("study-loading")
      })
      .catch((err) => {
        console.log(err.message)
        message.destroy("study-loading")
      })
  }, [selectedPatientIds?.patient_id, refresh])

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
        message.destroy("study-loading")
        setTotalPage(data.totalPage)
      })
      .catch((err) => console.log(err.message))
  }
  const columns: ColumnsType<DataType> = [
    {
      title: "检查项目",
      dataIndex: "protocols",
      key: "protocols",
      width: "27.5%",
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
                <div>{name || "暂无"}</div>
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
            {DateTime.fromISO(createdAt).toFormat("yyyy/LL/dd hh:mm:ss")}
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
      width: "11.1%",
      render: (patientHeight) => {
        return <div>{patientHeight + "cm"}</div>
      },
    },
    {
      title: "体重",
      dataIndex: "patientWeight",
      key: "patientWeight",
      width: "10%",
      render: (patientWeight) => {
        return <div>{patientWeight + "kg"}</div>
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
                  getStudyList(data.length === 1 ? 1 : currentPage, 10)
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
                      message.destroy("study-loading")
                    })
                    .catch((err) => {
                      console.log(err.message)
                      message.destroy("study-loading")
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
              isLine: false,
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
      // {
      //   label: "导出文件",
      //   need: "studyId",
      //   url: "/export",
      // },
    ],
    [selectedPatientIds],
  )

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
                      .with("/inspect", () => {
                        if (activationStatus.state !== "Activated")
                          return Modal.confirm({
                            title:
                              "骨密度仪" +
                              (ActivationStateEnumMap[activationStatus.state] ||
                                "未激活"),
                            content: isAdmin
                              ? "是否去激活软件？"
                              : "请联系售后工程师",
                            centered: true,
                            okText: "确认",
                            cancelText: "取消",
                            onCancel: () => {},
                            onOk: () => {
                              if (isAdmin) {
                                setLocation("/maintenance/software")
                              }
                            },
                          })
                        const studyId = uuidv4()
                        const patientId = selectedPatientIds?.patient_id
                        const protocolId = ProtocolTemplateIdMap["LeftForearm"]
                        if (!operator?.id) return message.info("请选择医师")
                        if (!patientId) return message.info("请选择患者")
                        const addStudy = async () => {
                          return await studyApiClient.addStudyInspect({
                            id: studyId,
                            operatorId: operator.id,
                            patientId,
                          })
                        }
                        addStudy()
                          .then(async () => {
                            await protocolApiClient
                              .bindProtocolAndStudy(undefined, {
                                params: { id: studyId, protocolId },
                              })
                              .then((p) => {
                                setLocation(
                                  "/inspect/patient/" +
                                    patientId +
                                    "/study/" +
                                    studyId +
                                    "/protocol/" +
                                    p.id,
                                )
                              })
                              .catch((err) => {
                                console.log(err.message)
                                message.error("绑定失败：" + err.message)
                              })
                          })
                          .catch((err) => {
                            console.log(err.message)
                            message.error("绑定检查失败：" + err.message)
                          })
                      })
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
                      .with("/export", () => {
                        const studyId = selectedPatientIds?.study_id
                        if (!studyId) return
                        const path = "/api/Dicom/study/" + studyId
                        window.location.href = path
                        message.success("导出成功")
                      })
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
      <div className={style.table}>
        <Table
          className={style.tableBox}
          columns={columns}
          dataSource={data}
          size="middle"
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
            showQuickJumper: true,
            onChange: pageChange,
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
