import { TeamOutlined } from "@ant-design/icons"
import { resetScanAtom } from "@atoms/system/system-atom"
import { Acquisition } from "@features/control/acquisition"
import { getItem } from "@pages/system/system"
import style from "@styles/pages/control/control.module.scss"
import { Menu, MenuProps } from "antd"
import csn from "classnames"
import { useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { P, match } from "ts-pattern"
import { useLocation } from "wouter"

export const Control: FC<{}> = () => {
  const [selectedKeys, setSelectedKeys] = useState("acquisition")

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <Menu
          className={style.menu}
          onClick={(e) => {
            setSelectedKeys(e.key)
          }}
          defaultOpenKeys={["allegation"]}
          selectedKeys={[selectedKeys]}
          mode="inline"
          items={items}
        />
      </div>
      <div className={style.content}>
        <Acquisition selectedKeys={selectedKeys} />
      </div>
    </div>
  )
}

const items: MenuProps["items"] = [
  getItem("指控", "allegation", <TeamOutlined />, [
    getItem("图像采集", "acquisition"),
    getItem("质控测量", "measurement"),
  ]),
]
