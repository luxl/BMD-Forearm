import { TeamOutlined } from "@ant-design/icons"
import { QaStatus, QaStatusAtom } from "@atoms/control/forearm-qa-atom"
import { Acquisition } from "@features/control/acquisition"
import { getItem } from "@pages/system/system"
import style from "@styles/pages/control/control.module.scss"
import { Menu, MenuProps, message } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useEffect, useState } from "react"

export const ForearmControl: FC<{}> = () => {
  const [selectedKeys, setSelectedKeys] = useAtom(QaStatusAtom)

  useEffect(() => {
    return () => {
      setSelectedKeys("acquisition")
      message.destroy()
    }
  }, [])

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <Menu
          className={style.menu}
          onClick={(e) => {
            // setSelectedKeys(e.key as QaStatus)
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
    getItem("质控采集", "acquisition"),
    getItem("质控测量", "measure"),
  ]),
]
