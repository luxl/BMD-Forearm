import { FC, useState } from "react"
import style from "@styles/features/system/settings-function.module.scss"
import csn from "classnames"
import { Button, Checkbox, Input, Modal, Pagination } from "antd"
import { CheckboxValueType } from "antd/es/checkbox/Group"
import {
  CloseOutlined,
  PlusOutlined,
  LeftOutlined,
  RightOutlined,
} from "@ant-design/icons"

export const SettingsProtocolTemplate: FC<{}> = () => {
  const [options, setOptions] = useState<{ label: string; value: string }[]>([
    { label: "Apple", value: "Apple" },
    { label: "Pear", value: "Pear" },
    { label: "Orange", value: "Orange" },
  ])
  const [addOpen, setAddOpen] = useState(false)

  const onChange = (checkedValues: CheckboxValueType[]) => {
    console.log("checked = ", checkedValues)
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
            defaultValue={["Apple"]}
            onChange={onChange}
          />
        </div>
      </div>
      <Modal className={style.protocolAdd} open={addOpen} width={"60vw"}>
        <div className={csn(style.list, "flex a-center")}>
          <div className={csn(style.custom, style.item)}>
            <Input placeholder="新建协议" />
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={csn(style.desc, "ellipsis")}>左侧股骨+正位脊柱</div>
            <div className={style.del}>
              <CloseOutlined />
            </div>
          </div>
          <div className={csn(style.btns, "flex a-center")}>
            <Button type="link">
              <PlusOutlined />
            </Button>
            <Pagination simple defaultCurrent={2} total={50} />
          </div>
        </div>
      </Modal>
    </>
  )
}
