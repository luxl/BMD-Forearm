import { BulbOutlined, SettingOutlined } from "@ant-design/icons"
import { resetScanAtom } from "@atoms/system/system-atom"
import { Page404 } from "@features/global/404"
import { Functions } from "@features/maintenance/functions"
import { Software } from "@features/maintenance/software"
import style from "@styles/pages/system/system.module.scss"
import { Menu, MenuProps } from "antd"
import csn from "classnames"
import { useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { P, match } from "ts-pattern"
import { Route, Switch, useLocation } from "wouter"

type MenuItem = Required<MenuProps>["items"][number]

export const Maintenance: FC<{}> = () => {
  const [selectedKeys, setSelectedKeys] = useState("software")
  const [location, setLocation] = useLocation()
  const refresh = useSetAtom(resetScanAtom)

  useEffect(() => {
    match(location)
      .with(
        P.when((s) => s.match("software")),
        () => setSelectedKeys("software"),
      )
      .otherwise(() => {
        setSelectedKeys("software")
      })
    return () => {
      refresh()
    }
  }, [])

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <Menu
          className={style.menu}
          onClick={(e) => {
            setSelectedKeys(e.key)
            setLocation("/" + e.key)
          }}
          defaultOpenKeys={["version", "settings"]}
          selectedKeys={[selectedKeys]}
          mode="inline"
          items={items}
        />
      </div>
      <div className={style.content}>
        <Switch>
          <Route path="/software">
            <Software />
          </Route>
          <Route path="/functions">
            <Functions />
          </Route>
          <Route>
            <Page404 />
          </Route>
        </Switch>
      </div>
    </div>
  )
}

function getItem(
  label: React.ReactNode,
  key: React.Key,
  icon?: React.ReactNode,
  children?: MenuItem[],
  type?: "group",
): MenuItem {
  return {
    key,
    icon,
    children,
    label,
    type,
  } as MenuItem
}
const items: MenuProps["items"] = [
  getItem("版本管理", "version", <BulbOutlined />, [
    getItem("软件激活", "software"),
  ]),
  getItem("设置", "settings", <SettingOutlined />, [
    getItem("功能设置", "functions"),
  ]),
]
