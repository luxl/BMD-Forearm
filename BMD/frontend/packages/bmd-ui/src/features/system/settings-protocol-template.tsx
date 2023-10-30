import { FC, useEffect, useRef, useState } from "react"
import style from "@styles/features/system/settings-function.module.scss"
import csn from "classnames"
import { Button, Checkbox, Input, Modal, Pagination, Transfer } from "antd"
import { CheckboxValueType } from "antd/es/checkbox/Group"
import {
  CloseOutlined,
  PlusOutlined,
  ArrowUpOutlined,
  RightOutlined,
} from "@ant-design/icons"
import { TransferDirection } from "antd/es/transfer"
import { PaginationProps } from "antd/lib"
import { useAtom } from "jotai"
import { FunctionAtom, ProtocolTemplateAtom } from "@atoms/system/system-atom"
import { protocolApiClient } from "@api/protocol-api"
import {
  SimpleKeyGetter,
  dBFilter,
  filter as doFilter,
  F as f$,
} from "@api/db-filter"
import { protocolTemplateSchema } from "@schema/protocol/protocol-schema"
import { systemApiClient } from "@api/system-api"
import { A, D, F, pipe } from "@mobily/ts-belt"
import { Function } from "@schema/system/system-schema"
import { match } from "ts-pattern"

export const SettingsProtocolTemplate: FC<{}> = ({}) => {
  const [protocolTemplate, setProtocolTemplate] = useAtom(ProtocolTemplateAtom)
  const [options, setOptions] = useState<{ label: string; value: string }[]>()
  const [checkList, setCheckList] = useState<string[]>([])
  const [addEditType, setAddEditType] = useState<"add" | "edit">("add")
  const [addOpen, setAddOpen] = useState(false)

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

  const onSave = () => {}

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
        onSave={onSave}
        type={addEditType}
      />
    </>
  )
}
interface RecordType {
  key: string
  title: string
  description: string
}

const mockData: RecordType[] = Array.from({ length: 10 }).map((_, i) => ({
  key: i.toString(),
  title: `骨密度${i + 1}`,
  description: `骨密度描述${i + 1}`,
}))

const AddOrEditTemplate: FC<{
  addOpen: boolean
  setAddOpen: (value: boolean) => void
  onSave: () => void
  type: "add" | "edit"
}> = ({ addOpen, setAddOpen, onSave, type }) => {
  const [targetKeys, setTargetKeys] = useState<string[]>([]) //右边
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]) //左边

  const onChange = (
    nextTargetKeys: string[],
    direction: TransferDirection,
    moveKeys: string[],
  ) => {
    setTargetKeys(nextTargetKeys)
  }

  const onSelectChange = (
    sourceSelectedKeys: string[],
    targetSelectedKeys: string[],
  ) => {
    setSelectedKeys([...sourceSelectedKeys, ...targetSelectedKeys])
  }

  const changePagination: PaginationProps["onChange"] = (page) => {
    console.log(page)
  }

  return (
    <Modal
      className={style.protocolAdd}
      open={addOpen}
      width={"50vw"}
      onCancel={() => setAddOpen(false)}
      maskClosable={false}
      onOk={onSave}
    >
      <div
        className={csn(
          style.list,
          type === "add" ? "" : "hidden",
          "flex a-center",
        )}
      >
        <div className={csn(style.custom, style.item)}>
          <Input placeholder="新建协议" />
        </div>
        {[1, 2, 3, 4].map((v, k) => {
          return (
            <div
              className={csn(
                style.item,
                // style.active,
                "flex a-center",
              )}
              key={v}
              onDoubleClick={() => {}}
            >
              <div className={csn(style.desc, "ellipsis")}>
                左侧股骨+正位脊柱
              </div>
              <div className={style.del}>
                <CloseOutlined />
              </div>
              <Input
                className={style.input}
                defaultValue={"左侧股骨+正位脊柱"}
                disabled
                onBlur={(e) => {
                  console.log(e.target.value)
                }}
              />
            </div>
          )
        })}
        <div className={csn(style.btns, "flex a-center")}>
          <Button type="link" className={type === "add" ? "hidden" : ""}>
            <PlusOutlined />
          </Button>
          <Pagination
            className={style.addPagination}
            simple
            defaultCurrent={2}
            total={50}
            onChange={changePagination}
          />
        </div>
      </div>
      <Transfer
        className={style.transfer}
        showSearch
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
