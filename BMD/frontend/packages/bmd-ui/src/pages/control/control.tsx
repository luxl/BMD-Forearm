import { TeamOutlined } from "@ant-design/icons"
import { ControlStatus, ControlStatusAtom } from "@atoms/control/control-atom"
import { Acquisition } from "@features/control/acquisition"
import { getItem } from "@pages/system/system"
import style from "@styles/pages/control/control.module.scss"
import { Menu, MenuProps } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useState } from "react"

export const Control: FC<{}> = () => {
  const [selectedKeys, setSelectedKeys] = useAtom(ControlStatusAtom)

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <Menu
          className={style.menu}
          onClick={(e) => {
            setSelectedKeys(e.key as ControlStatus)
          }}
          defaultOpenKeys={["allegation"]}
          selectedKeys={[selectedKeys]}
          mode="inline"
          items={items}
        />
      </div>
      <div className={style.content}>
        <Acquisition />
      </div>
    </div>
  )
}

const items: MenuProps["items"] = [
  getItem("质控", "allegation", <TeamOutlined />, [
    getItem("图像采集", "acquisition"),
    getItem("质控测量", "measure"),
  ]),
]
