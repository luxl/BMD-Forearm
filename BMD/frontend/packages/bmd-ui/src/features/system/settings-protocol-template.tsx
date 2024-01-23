import {
  CloseOutlined,
  PicRightOutlined,
  PlusOutlined,
} from "@ant-design/icons"
import { filter as doFilter } from "@api/db-filter"
import { systemApiClient } from "@api/system-api"
import { ProtocolType, ProtocolTypeZh } from "@atoms/study/protocol-scan-atom"
import {
  AddReportTemplateAtom,
  AddSettingTemplateAtom,
  BoneDensityNotContainTZ,
  ProtocolTemplateAtom,
  RefreshAtom,
  SettingOtherAtom,
} from "@atoms/system/system-atom"
import { A, D, F, pipe } from "@mobily/ts-belt"
import {
  SettingTemplate,
  SettingTemplateSchema,
} from "@schema/system/system-schema"
import style from "@styles/features/system/settings-function.module.scss"
import {
  Button,
  Checkbox,
  Input,
  Menu,
  MenuProps,
  Modal,
  Pagination,
  Popconfirm,
  Transfer,
  message,
} from "antd"
import { CheckboxValueType } from "antd/es/checkbox/Group"
import { TransferDirection } from "antd/es/transfer"
import { PaginationProps } from "antd/lib"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { P, match } from "ts-pattern"
import { v4 as uuidv4 } from "uuid"
import { ReportModeHasTZ } from "./report-mode-has-tz"
import { ReportModeNotTZ } from "./report-mode-not-tz"
import { ReportModeOther } from "./report-mode-other"
import { DateTime } from "luxon"

export const SettingsProtocolTemplate: FC<{ onRefresh: () => void }> = ({
  onRefresh,
}) => {
  const [protocolTemplate, setProtocolTemplate] = useAtom(ProtocolTemplateAtom)
  const [options, setOptions] = useState<{ label: string; value: string }[]>()
  const [checkList, setCheckList] = useState<string[]>([])
  const [addEditType, setAddEditType] = useState<"add" | "look">("look")
  const [addOpen, setAddOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  useEffect(() => {
    let optionList = protocolTemplate.map((s) => ({
      label: s.protocol.name || "暂无",
      value: s.protocol.id,
    }))
    setOptions(optionList)
    let list = pipe(
      protocolTemplate,
      A.map((s) => (s.isDisplayable ? s.protocol.id : "")),
      A.filter((s) => s !== ""),
      F.toMutable,
    )
    setCheckList(list)
  }, [protocolTemplate])

  const onChange = (checkedValues: CheckboxValueType[]) => {
    setCheckList(checkedValues as string[])
    let newTemplate = pipe(
      protocolTemplate,
      A.map((s) => {
        const isDisplayable = match(checkedValues.includes(s.protocol.id))
          .with(true, () => true)
          .otherwise(() => false)
        return {
          ...s,
          isDisplayable,
        }
      }),
      F.toMutable,
    )
    setProtocolTemplate(newTemplate)
  }

  return (
    <>
      <div className={style.protocol}>
        <div className={csn(style.header, "flex a-center")}>
          <div className={style.title}>检查项目配置</div>
          <Button type="primary" size="large" onClick={() => setAddOpen(true)}>
            自定义检查
          </Button>
        </div>
        <div className={style.protocolList}>
          <Checkbox.Group
            className={style.checkbox}
            options={options}
            value={checkList}
            onChange={onChange}
          />
        </div>
      </div>
      <AddOrEditTemplate
        addOpen={addOpen}
        setAddOpen={setAddOpen}
        type={addEditType}
        setType={setAddEditType}
        setReportOpen={setReportOpen}
        onRefresh={onRefresh}
      />
      <AddReport
        addOpen={reportOpen}
        setAddOpen={setReportOpen}
        setTemplateOpen={setAddOpen}
      />
    </>
  )
}
interface RecordType {
  key: string
  title: string
}

const AddOrEditTemplate: FC<{
  addOpen: boolean
  setAddOpen: (value: boolean) => void
  setReportOpen: (value: boolean) => void
  type: "add" | "look"
  setType: (type: "add" | "look") => void
  onRefresh: () => void
}> = ({ addOpen, setAddOpen, type, setType, setReportOpen, onRefresh }) => {
  const [templateData, setTemplateData] = useState<SettingTemplate[]>([])
  const [originalData, setOriginalData] = useState<ProtocolType[]>([])
  const [targetKeys, setTargetKeys] = useState<string[]>([]) //右边
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]) //左边
  const [newTemplate, setNewTemplate] = useAtom(AddSettingTemplateAtom)
  const [selectedProtocolId, setSelectedProtocolId] = useState("")
  const [selectedProtocolName, setSelectedProtocolName] = useState<
    string | null
  >("")
  const inputRefList = useRef<any>({})
  const [currentPage, setCurrentPage] = useState(1)
  const [total, setTotal] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const newTemplateId = uuidv4()
  const [refresh, setRefresh] = useAtom(RefreshAtom)

  const getTemplateList = (page = 1, size = pageSize) => {
    const getList = async () => {
      const data = doFilter(SettingTemplateSchema).Done({
        PageIndex: page ? page : currentPage,
        PageSize: size ? size : pageSize,
      })
      return await systemApiClient.getSettingTemplate(data)
    }
    getList()
      .then((data) => {
        if (data.value) {
          setTemplateData(data.value)
          setTotal(data.totalCount)
        }
      })
      .catch((err) => console.log(err))
  }
  const getOriginalList = () => {
    const getList = async () => {
      return await systemApiClient.getAvailableScans()
    }
    getList()
      .then((data) => {
        const list = pipe(
          data,
          A.filter((s) => s !== "WaterModel"),
          F.toMutable,
        )
        setOriginalData(list)
      })
      .catch((err) => console.log(err))
  }

  useEffect(() => {
    getTemplateList()
    getOriginalList()
  }, [refresh])

  useEffect(() => {
    const list = pipe(
      templateData,
      A.filter((s) => s.protocol.id === selectedProtocolId),
      A.flatMap((s) => s.templateScans?.flatMap((v) => v.scan)),
      F.toMutable,
    )
    setTargetKeys(list)
    setSelectedKeys((prev) =>
      pipe(prev, A.difference(list as string[]), F.toMutable),
    )
  }, [selectedProtocolId])

  const mockData: RecordType[] = originalData.map((v, i) => ({
    key: v,
    title: ProtocolTypeZh[v] || "",
  }))

  const onChange = (
    nextTargetKeys: string[],
    direction: TransferDirection,
    moveKeys: string[],
  ) => {
    if (direction === "right") {
      let list = targetKeys
      list.push(...moveKeys)
      setTargetKeys([...list])
    } else {
      setTargetKeys(nextTargetKeys)
    }
    setNewTemplate((prev) =>
      pipe(
        prev,
        D.set(
          "templateScans",
          nextTargetKeys.flatMap((s, k) => ({
            index: k,
            scan: s,
          })),
        ),
      ),
    )
  }

  const onSelectChange = (
    sourceSelectedKeys: string[],
    targetSelectedKeys: string[],
  ) => {
    setSelectedKeys([...targetSelectedKeys, ...sourceSelectedKeys])
  }

  const changePagination: PaginationProps["onChange"] = (page) => {
    getTemplateList(page)
    setCurrentPage(page)
  }
  const onSave = () => {
    if (type === "look") {
      onBack()
    } else {
      if (
        !newTemplate.templateScans ||
        newTemplate.templateScans?.length === 0
      ) {
        return message.info("协议未添加内容")
      }
      Modal.success({
        content: "保存成功，前往报告模板",
        okText: "查看报告模板",
        centered: true,
        onOk: () => {
          setReportOpen(true)
          setAddOpen(false)
        },
      })
    }
  }
  const onCancel = () => {
    if (type === "add") {
      Modal.confirm({
        title: "提示未保存,是否退出",
        centered: true,
        className: style.tips,
        onCancel: () => {},
        onOk: () => {
          onBack()
        },
      })
    } else {
      onBack()
    }
  }
  const onBack = () => {
    setType("look")
    setAddOpen(false)
    setNewTemplate(D.makeEmpty())
    setTargetKeys([])
    setSelectedKeys([])
    setSelectedProtocolId("")
    setCurrentPage(1)
    setPageSize(5)
  }
  useEffect(() => {
    onBack()
  }, [refresh])

  const changeTemplateName = async (
    newName: string,
    record: SettingTemplate,
  ) => {
    if (newName === record.protocol.name) return false
    let protocolTemplateItem = {
      protocol: pipe(record.protocol, D.set("name", newName)),
      templateScans: record.templateScans,
      createdAt: record.createdAt,
      reportTemplate: record.reportTemplate,
    }
    await systemApiClient
      // @ts-ignore
      .putSettingTemplate(protocolTemplateItem)
      .then(() => {
        message.success("修改成功")
        getTemplateList()
        onRefresh()
      })
      .catch((err) => {
        console.log(err)
        message.error("修改失败")
      })
  }

  return (
    <Modal
      className={style.protocolAdd}
      open={addOpen}
      width={960}
      centered
      onCancel={onCancel}
      maskClosable={false}
      onOk={onSave}
    >
      <div className={csn(style.listBox, "flex a-center")}>
        <div className={csn(style.list, "flex a-center")}>
          <div
            className={csn(
              style.custom,
              style.item,
              type === "add" ? style.active : "hidden",
            )}
            onDoubleClick={() => {
              if (inputRefList && inputRefList.current[6])
                inputRefList.current[6].focus()
            }}
          >
            <div className={csn(style.desc, "ellipsis")}>
              {(newTemplate && newTemplate.protocol?.name) || "新建协议"}
            </div>
            <Input
              ref={(element) => (inputRefList.current[6] = element)}
              className={style.input}
              placeholder="新建协议"
              value={(newTemplate && newTemplate.protocol?.name) || ""}
              onChange={(e) => {
                setNewTemplate((prev) =>
                  pipe(
                    prev,
                    D.set("protocol", {
                      id: newTemplateId,
                      name: e.target.value,
                      description: "",
                    }),
                  ),
                )
              }}
            />
          </div>
          {templateData.map((v, k) => {
            return (
              <div
                className={csn(
                  style.item,
                  v.protocol.id === selectedProtocolId ? style.active : "",
                  "flex a-center",
                )}
                key={k}
                onDoubleClick={() => {
                  if (type === "add") return
                  if (inputRefList && inputRefList.current[k])
                    inputRefList.current[k].focus()
                }}
                onClick={() => {
                  if (type === "look") {
                    setSelectedProtocolId(v.protocol.id)
                    setSelectedProtocolName(v.protocol.name)
                  } else {
                    message.info("新建协议未完成，请继续完成添加")
                  }
                }}
              >
                <div className={csn(style.desc, "ellipsis")}>
                  {v.protocol.name}
                </div>
                <Popconfirm
                  title="是否确认删除？"
                  description="注意：删除检查协议后，对应的报告模板也会被删除！！！"
                  onConfirm={() => {
                    systemApiClient
                      .deleteProtocolTemplate(undefined, {
                        params: { id: v.protocol.id },
                      })
                      .then(() => {
                        message.success("删除成功")
                        getTemplateList()
                        setTargetKeys([])
                        setSelectedKeys([])
                        setType("look")
                        setSelectedProtocolId("")
                        setRefresh((prev) => prev + 1)
                      })
                      .catch((err) => {
                        message.error("删除失败")
                        console.log(err)
                      })
                  }}
                >
                  <div className={style.del}>
                    <CloseOutlined />
                  </div>
                </Popconfirm>
                <Input
                  ref={(element) => (inputRefList.current[k] = element)}
                  className={style.input}
                  value={selectedProtocolName || ""}
                  onChange={(e) => setSelectedProtocolName(e.target.value)}
                  onBlur={(e) => {
                    changeTemplateName(e.target.value, v)
                  }}
                />
              </div>
            )
          })}
        </div>
        <div className={csn(style.btns, "flex a-center")}>
          <Button
            type="link"
            className={type === "add" ? "hidden" : ""}
            onClick={() => {
              getTemplateList(1, 4)
              setPageSize(4)
              setType("add")
              setTargetKeys([])
              setSelectedKeys([])
              setSelectedProtocolId("")
              setNewTemplate((prev) =>
                pipe(
                  prev,
                  D.set("protocol", {
                    id: newTemplateId,
                    name: "新建协议",
                    description: "",
                  }),
                ),
              )
              if (inputRefList && inputRefList.current[6])
                inputRefList.current[6].focus()
            }}
          >
            <PlusOutlined />
          </Button>
          <Pagination
            className={style.addPagination}
            simple
            current={currentPage}
            total={total}
            pageSize={pageSize}
            onChange={changePagination}
          />
        </div>
      </div>
      <Transfer
        className={style.transfer}
        showSearch
        disabled={type === "look"}
        dataSource={mockData}
        targetKeys={targetKeys}
        selectedKeys={selectedKeys}
        onSelectChange={onSelectChange}
        onChange={onChange}
        render={(item) => item.title}
      />
    </Modal>
  )
}

type MenuItem = Required<MenuProps>["items"][number]

function getItem(
  label: React.ReactNode,
  key?: React.Key | null,
  icon?: React.ReactNode,
  children?: MenuItem[],
): MenuItem {
  return {
    key,
    icon,
    children,
    label,
  } as MenuItem
}
const AddReport: FC<{
  addOpen: boolean
  setAddOpen: (value: boolean) => void
  setTemplateOpen: (value: boolean) => void
}> = ({ addOpen, setAddOpen, setTemplateOpen }) => {
  const [newTemplate, setNewTemplate] = useAtom(AddSettingTemplateAtom)
  const [newReportTemplate, setReportTemplate] = useAtom(AddReportTemplateAtom)
  const [settingOther, setSettingOther] = useAtom(SettingOtherAtom)
  const [checkList, setCheckList] = useState<string[]>([])
  const setRefresh = useSetAtom(RefreshAtom)

  useEffect(() => {
    setReportTemplate({
      hospital_name: "",
      report_name: "",
      is_original: false,
      patient_detail: {
        id: true,
        name: true,
        sex: true,
        race: true,
        age: true,
        birthday: true,
        check_parts: true,
        risk_factors: true,
      },
      reports:
        newTemplate?.templateScans?.map((s) => ({
          type: s.scan,
          image: true,
          echarts: true,
          result_table: true,
        })) || [],
      remark: true,
      remarkDesc: "",
      images: true,
      echarts: true,
    })
    setCheckList([
      "id",
      "name",
      "age",
      "sex",
      "race",
      "birthday",
      "check_parts",
      "risk_factors",
    ])
    const getSetting = async () => {
      return await systemApiClient.getSettingOther()
    }
    getSetting()
      .then((data) => {
        setSettingOther(data)
        if (data.systemParameters.hospitalName) {
          setReportTemplate((prev) =>
            pipe(
              prev,
              D.set("hospital_name", data.systemParameters.hospitalName),
            ),
          )
        }
      })
      .catch((err) => console.log(err))
  }, [setTemplateOpen])

  const onCancel = () => {
    setAddOpen(false)
    setTemplateOpen(true)
  }

  const onSave = () => {
    let data = newTemplate
    data.reportTemplate = JSON.stringify(newReportTemplate)
    data.createdAt = DateTime.now()
    const addTemplate = async () => {
      // @ts-ignore
      return await systemApiClient.postSettingTemplate(data)
    }
    addTemplate()
      .then(() => {
        message.success("添加成功")
        setAddOpen(false)
        setReportTemplate(D.makeEmpty())
        setNewTemplate(D.makeEmpty())
        setRefresh((prev) => prev + 1)
      })
      .catch((err) => {
        console.log(err)
        message.error("添加失败")
      })
  }
  const items: MenuItem[] = [
    getItem("新增模板", "sub", <PicRightOutlined />, [
      getItem(newTemplate?.protocol?.name || "新增模板", "sub-1"),
    ]),
  ]

  const hasTz = useMemo(() => {
    const hasTzList = newTemplate?.templateScans?.filter((s) =>
      match(s.scan)
        .with(
          "LeftHand",
          "RightHand",
          "LeftOrthopedicKnee",
          "RightOrthopedicKnee",
          "LeftOrthopedicHip",
          "RightOrthopedicHip",
          "LateralSpine",
          () => false,
        )
        .otherwise(() => true),
    )
    return match(hasTzList && hasTzList?.length > 0)
      .with(true, () => true)
      .otherwise(() => false)
  }, [newTemplate])
  return (
    <Modal
      centered
      className={style.addReport}
      open={addOpen}
      width={1536}
      maskClosable={false}
      footer={false}
      onCancel={onCancel}
    >
      <div className={csn(style.box, "flex")}>
        <div className={style.menu}>
          <Menu
            style={{ width: 216 }}
            defaultOpenKeys={["sub"]}
            defaultSelectedKeys={["sub-1"]}
            mode="inline"
            items={items}
          />
        </div>
        <div className={csn(style.content)}>
          {newTemplate.templateScans && newTemplate.templateScans.length > 4 ? (
            <div className={style.otherMode}>
              {newTemplate.templateScans?.map((s, k) => {
                return (
                  <div key={k}>
                    <BaseInfo
                      type={s.scan}
                      children={<ReportModeOther type={s.scan} />}
                    />
                  </div>
                )
              })}
            </div>
          ) : (
            <div className={style.modeBox}>
              {hasTz ? (
                <BaseInfo children={<ReportModeHasTZ />} />
              ) : (
                <BaseInfo children={<ReportModeNotTZ />} />
              )}
            </div>
          )}
        </div>
        <div className={csn(style.right)}>
          <div className={style.list}>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>医院名称：</div>
              <div className={style.desc}>
                <Input
                  className={style.input}
                  placeholder="请输入内容"
                  value={newReportTemplate.hospital_name}
                  onChange={(e) => {
                    setReportTemplate((prev) =>
                      pipe(prev, D.set("hospital_name", e.target.value)),
                    )
                  }}
                />
              </div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>报告名称：</div>
              <div className={style.desc}>
                <Input
                  className={style.input}
                  value={newReportTemplate.report_name}
                  placeholder="请输入内容"
                  onChange={(e) => {
                    setReportTemplate((prev) =>
                      pipe(prev, D.set("report_name", e.target.value)),
                    )
                  }}
                />
              </div>
            </div>
            <div className={csn(style.item)}>
              <div className={style.title}>患者信息</div>
              <div className={style.group}>
                <Checkbox.Group
                  value={checkList}
                  onChange={(e) => {
                    setCheckList(e as string[])
                    setReportTemplate((prev) =>
                      pipe(
                        prev,
                        D.set("patient_detail", {
                          id: e.includes("id"),
                          name: e.includes("name"),
                          sex: e.includes("sex"),
                          race: e.includes("race"),
                          age: e.includes("age"),
                          birthday: e.includes("birthday"),
                          check_parts: e.includes("check_parts"),
                          risk_factors: e.includes("risk_factors"),
                        }),
                      ),
                    )
                  }}
                  options={[
                    { label: "ID", value: "id" },
                    { label: "姓名", value: "name" },
                    { label: "性别", value: "sex" },
                    { label: "族裔", value: "race" },
                    { label: "年龄", value: "age" },
                    { label: "出生日期", value: "birthday" },
                    { label: "检查部位", value: "check_parts" },
                    { label: "风险因素", value: "risk_factors" },
                  ]}
                />
              </div>
            </div>
            <div
              className={csn(
                style.item,
                "flex a-center",
                newTemplate.templateScans &&
                  newTemplate.templateScans.length > 4
                  ? "hidden"
                  : "",
              )}
            >
              <div className={style.groupTitle}>影像</div>
              <Button
                className={style.del}
                type="text"
                onClick={() => {
                  setReportTemplate((prev) =>
                    pipe(prev, D.set("images", !prev.images)),
                  )
                  setReportTemplate((prev) =>
                    pipe(
                      prev,
                      D.set(
                        "reports",
                        prev.reports?.map((s) => ({
                          type: s.type,
                          image: !s.image,
                          echarts: s.echarts,
                          result_table: s.result_table,
                        })),
                      ),
                    ),
                  )
                }}
              >
                {newReportTemplate.images ? (
                  <CloseOutlined />
                ) : (
                  <PlusOutlined />
                )}
              </Button>
            </div>
            <div
              className={csn(
                style.item,
                "flex a-center",
                hasTz ? "" : "hidden",
                newTemplate.templateScans &&
                  newTemplate.templateScans.length > 4
                  ? "hidden"
                  : "",
              )}
            >
              <div className={style.groupTitle}>图表</div>
              <Button
                className={style.del}
                type="text"
                onClick={() => {
                  setReportTemplate((prev) =>
                    pipe(prev, D.set("echarts", !prev.echarts)),
                  )
                  setReportTemplate((prev) =>
                    pipe(
                      prev,
                      D.set(
                        "reports",
                        prev.reports?.map((s) => ({
                          type: s.type,
                          image: s.image,
                          echarts: !s.echarts,
                          result_table: s.result_table,
                        })),
                      ),
                    ),
                  )
                }}
              >
                {newReportTemplate.echarts ? (
                  <CloseOutlined />
                ) : (
                  <PlusOutlined />
                )}
              </Button>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>备注</div>
              <div className={style.desc}>
                <Input
                  className={style.input}
                  placeholder="请输入内容"
                  value={newReportTemplate.remarkDesc}
                  onChange={(e) => {
                    setReportTemplate((prev) =>
                      pipe(prev, D.set("remarkDesc", e.target.value)),
                    )
                  }}
                />
              </div>
              <Button
                className={style.del}
                type="text"
                onClick={() => {
                  setReportTemplate((prev) =>
                    pipe(prev, D.set("remark", !prev.remark)),
                  )
                }}
              >
                {newReportTemplate.remark ? (
                  <CloseOutlined />
                ) : (
                  <PlusOutlined />
                )}
              </Button>
            </div>
          </div>
          <div className={csn(style.btns, "flex a-center")}>
            <Button type="default" onClick={onCancel}>
              取消
            </Button>
            <Button type="primary" onClick={onSave}>
              确认
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
export const BaseInfo: FC<{
  children: ReactNode
  type?: ProtocolType
}> = ({ children, type }) => {
  const [newTemplate, setNewTemplate] = useAtom(AddSettingTemplateAtom)
  const [newReportTemplate, setReportTemplate] = useAtom(AddReportTemplateAtom)
  const options = [
    { label: "ID", value: "20231212121212", key: "id" },
    { label: "姓名", value: "张三", key: "name" },
    { label: "性别", value: "男", key: "sex" },
    { label: "族裔", value: "XX", key: "race" },
    { label: "年龄", value: "28岁", key: "age" },
    { label: "出生日期", value: "1991-01-02", key: "birthday" },
    {
      label: "检查部位",
      value: type
        ? ProtocolTypeZh[type]
        : newTemplate.templateScans
            ?.map((s) => ProtocolTypeZh[s.scan])
            .join("+"),
      key: "check_parts",
    },
  ]
  return (
    <div className={style.info}>
      <div className={style.hospital}>
        {newReportTemplate.hospital_name || "医院名称"}
      </div>
      <div className={style.reportTitle}>
        {newReportTemplate.report_name || "报告名称"}
      </div>
      <div className={style.patient}>
        <div className={style.title}>患者信息</div>
        <div className={csn(style.list, "flex a-center wrap")}>
          {options.map((v) => {
            return (
              <div
                key={v.key}
                className={csn(
                  style.item,
                  "flex a-center",
                  match([v.key, newReportTemplate?.patient_detail])
                    .with(["id", P.when((s) => s?.id === true)], () => true)
                    .with(["name", P.when((s) => s?.name === true)], () => true)
                    .with(["sex", P.when((s) => s?.sex === true)], () => true)
                    .with(["race", P.when((s) => s?.race === true)], () => true)
                    .with(["age", P.when((s) => s?.age === true)], () => true)
                    .with(
                      ["birthday", P.when((s) => s?.birthday === true)],
                      () => true,
                    )
                    .with(
                      ["check_parts", P.when((s) => s?.check_parts === true)],
                      () => true,
                    )
                    .otherwise(() => false)
                    ? ""
                    : "hidden",
                )}
              >
                <div className={style.label}>{v.label}: </div>
                <div className={style.desc}>{v.value}</div>
              </div>
            )
          })}
          <div
            className={csn(
              style.item,
              style.risk,
              newReportTemplate?.patient_detail?.risk_factors ? "" : "hidden",
              "flex",
            )}
          >
            <div className={style.label}>风险因素:</div>
            <div className={style.desc}></div>
          </div>
        </div>
      </div>
      <div className={style.child}>{children}</div>
      <div className={newReportTemplate?.remark ? style.remark : "hidden"}>
        备注：<span>{newReportTemplate.remarkDesc}</span>
      </div>
      <div className={style.signature}>签名：</div>
    </div>
  )
}
