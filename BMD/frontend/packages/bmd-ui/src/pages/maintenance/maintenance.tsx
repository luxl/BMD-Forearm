import { BulbOutlined, ToolOutlined } from "@ant-design/icons"
import { resetScanAtom } from "@atoms/system/system-atom"
import { Page404 } from "@features/global/404"
import { Calibration } from "@features/maintenance/calibration"
import { Functions } from "@features/maintenance/functions"
import { Software } from "@features/maintenance/software"
import style from "@styles/pages/system/system.module.scss"
import { Menu, MenuProps, message } from "antd"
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
        P.when((s) => s.match("functions")),
        () => setSelectedKeys("functions"),
      )
      .with(
        P.when((s) => s.match("parameter")),
        () => setSelectedKeys("parameter"),
      )
      .otherwise(() => {
        setSelectedKeys("software")
      })
    return () => {
      refresh()
      message.destroy()
    }
  }, [location])

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <Menu
          className={style.menu}
          onClick={(e) => {
            setSelectedKeys(e.key)
            setLocation("/" + e.key)
          }}
          defaultOpenKeys={["version", "settings", "calibration"]}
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
          <Route path="/parameter">
            <Calibration />
          </Route>
          <Route>
            <Page404 />
          </Route>
        </Switch>
      </div>
    </div>
  )
}
const SettingIcon = () => {
  return (
    <svg
      width="16"
      height="18"
      viewBox="0 0 16 18"
      fill=""
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M11.7496 9C11.7496 11.0711 10.0707 12.75 7.9996 12.75C5.92853 12.75 4.2496 11.0711 4.2496 9C4.2496 6.92893 5.92853 5.25 7.9996 5.25C10.0707 5.25 11.7496 6.92893 11.7496 9ZM10.4996 9C10.4996 7.61929 9.38031 6.5 7.9996 6.5C6.61889 6.5 5.4996 7.61929 5.4996 9C5.4996 10.3807 6.61889 11.5 7.9996 11.5C9.38031 11.5 10.4996 10.3807 10.4996 9Z"
        fill="black"
        fillOpacity="0.6"
      />
      <path
        d="M7.9996 0.5625L15.5773 4.78125V13.2188L7.9996 17.4375L0.421875 13.2188V4.78125L7.9996 0.5625ZM1.67188 5.516V12.484L7.9996 16.0068L14.3273 12.484V5.516L7.9996 1.99316L1.67188 5.516Z"
        fill="black"
        fillOpacity="0.6"
      />
    </svg>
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
  getItem(
    "设置",
    "settings",
    <div>
      <SettingIcon />
    </div>,
    [getItem("功能设置", "functions")],
  ),
  getItem(
    "维护",
    "calibration",
    <div>
      <ToolOutlined />
    </div>,
    [getItem("参数校准", "parameter")],
  ),
]
