import {
  CloseOutlined,
  PicRightOutlined,
  PlusOutlined,
} from "@ant-design/icons"
import { filter as doFilter } from "@api/db-filter"
import { systemApiClient } from "@api/system-api"
import { ProtocolType, ProtocolTypeZh } from "@atoms/study/protocol-scan-atom"
import {
  AddSettingTemplateAtom,
  ProtocolTemplateAtom,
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
import { useAtom } from "jotai"
import { FC, useEffect, useRef, useState } from "react"
import { match } from "ts-pattern"
import { v4 as uuidv4 } from "uuid"
import { ReportModeHasTZ } from "./report-mode-has-tz"
import { ReportModeNotTZ } from "./report-mode-not-tz"

export const SettingsProtocolTemplate: FC<{}> = ({}) => {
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
        <div className={style.list}>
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
}> = ({ addOpen, setAddOpen, type, setType, setReportOpen }) => {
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
  const newTemplateId = uuidv4()

  const getTemplateList = (page = 1, size = 5) => {
    const getList = async () => {
      const data = doFilter(SettingTemplateSchema).Done({
        PageIndex: page ? page : currentPage,
        PageSize: size ? size : 5,
      })
      return await systemApiClient.getSettingTemplate(data)
    }
    getList()
      .then((data) => {
        if (data.value) {
          setTemplateData(data.value)
        }
      })
      .catch((err) => console.log(err))
  }
  const getOriginalList = () => {
    const getList = async () => {
      return await systemApiClient.getAvailableScans()
    }
    getList()
      .then(setOriginalData)
      .catch((err) => console.log(err))
  }

  useEffect(() => {
    getTemplateList()
    getOriginalList()
  }, [])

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
    setTargetKeys(nextTargetKeys)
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
  }
  const onSave = () => {
    if (pipe(newTemplate, D.isEmpty)) return message.info("你未做任何操作")
    if (!newTemplate.templateScans || newTemplate.templateScans?.length === 0) {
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
  const onCancel = () => {
    setType("look")
    setAddOpen(false)
    setNewTemplate(D.makeEmpty())
    setTargetKeys([])
    setSelectedKeys([])
    setSelectedProtocolId("")
    setCurrentPage(1)
  }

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
      .putSettingTemplate(protocolTemplateItem)
      .then(() => {
        message.success("修改成功")
        getTemplateList()
      })
      .catch((err) => {
        console.log(err)
        message.error("修改失败，" + err.message)
      })
  }

  return (
    <Modal
      className={style.protocolAdd}
      open={addOpen}
      width={"50vw"}
      centered
      onCancel={onCancel}
      maskClosable={false}
      onOk={onSave}
    >
      <div className={csn(style.list, "flex a-center")}>
        <div
          className={csn(
            style.custom,
            style.item,
            type === "add" ? "" : "hidden",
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
                if (inputRefList && inputRefList.current[k])
                  inputRefList.current[k].focus()
              }}
              onClick={() => {
                setSelectedProtocolId(v.protocol.id)
                setSelectedProtocolName(v.protocol.name)
              }}
            >
              <div className={csn(style.desc, "ellipsis")}>
                {v.protocol.name}
              </div>
              <Popconfirm
                title="是否确认删除？"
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
                    })
                    .catch((err) => {
                      message.error("删除失败，" + err.message)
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
        <div className={csn(style.btns, "flex a-center")}>
          <Button
            type="link"
            className={type === "add" ? "hidden" : ""}
            onClick={() => {
              getTemplateList(1, 4)
              setType("add")
              setTargetKeys([])
              setSelectedKeys([])
              setSelectedProtocolId("")
              setNewTemplate((prev) =>
                pipe(
                  prev,
                  D.set("protocol", {
                    id: newTemplateId,
                    name: "新建检查",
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
            defaultCurrent={currentPage}
            total={total}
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

  const onCancel = () => {
    setAddOpen(false)
    setTemplateOpen(true)
  }

  const onSave = () => {
    setAddOpen(false)
  }
  const items: MenuItem[] = [
    getItem("新增模板", "sub", <PicRightOutlined />, [
      getItem("新增模板", "sub-1"),
    ]),
  ]
  return (
    <Modal
      centered
      className={style.addReport}
      open={addOpen}
      width={"80vw"}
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
          <div className={style.hospital}>医院名称</div>
          <div className={style.reportTitle}>报告名称</div>
          <div className={style.patient}>
            <div className={style.title}>患者信息</div>
            <div className={csn(style.list, "flex a-center wrap")}>
              {[1, 2, 3, 4, 5, 6].map((v) => {
                return (
                  <div className={csn(style.item, "flex a-center")} key={v}>
                    <div className={style.label}>姓名</div>
                    <div className={style.desc}>xxxxx</div>
                  </div>
                )
              })}
              <div className={csn(style.item, style.risk, "flex")}>
                <div className={style.label}>风险因素:</div>
                <div className={style.desc}></div>
              </div>
            </div>
          </div>
          <div className={style.mode1}>
            <ReportModeNotTZ />
          </div>
          <div className={style.mode2}>
            <ReportModeHasTZ />
          </div>
          <div className={style.remark}></div>
          <div className={style.signature}></div>
        </div>
        <div className={csn(style.right)}>
          <div className={style.list}>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>医院名称：</div>
              <div className={style.desc}>
                <Input className={style.input} placeholder="请输入内容" />
              </div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>报告名称：</div>
              <div className={style.desc}>
                <Input className={style.input} placeholder="请输入内容" />
              </div>
            </div>
            <div className={csn(style.item)}>
              <div className={style.title}>患者信息</div>
              <div className={style.group}>
                <Checkbox.Group
                  defaultValue={[
                    "id",
                    "name",
                    "age",
                    "sex",
                    "race",
                    "birthday",
                    "check_parts",
                    "risk_factors",
                  ]}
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
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.groupTitle}>影像</div>
              <Button className={style.del} type="text">
                <CloseOutlined />
              </Button>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>备注</div>
              <div className={style.desc}>
                <Input className={style.input} placeholder="请输入内容" />
              </div>
              <Button className={style.del} type="text">
                <CloseOutlined />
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
