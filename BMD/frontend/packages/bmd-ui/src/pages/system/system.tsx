import { BulbOutlined, SettingOutlined, TeamOutlined } from "@ant-design/icons"
import { resetScanAtom } from "@atoms/system/system-atom"
import { Page404 } from "@features/global/404"
import { DataManage } from "@features/system/data-manage"
import { HelpContactUs } from "@features/system/help-contact-us"
import { HelpInstructions } from "@features/system/help-instructions"
import { OperatorList } from "@features/system/operator-list"
import { SettingsCamera } from "@features/system/settings-camera"
import { SettingsFunction } from "@features/system/settings-function"
import { SettingsOther } from "@features/system/settings-other"
import { SettingsResetPwd } from "@features/system/settings-reset-pwd"
import style from "@styles/pages/system/system.module.scss"
import { Menu, MenuProps, message } from "antd"
import csn from "classnames"
import { useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { P, match } from "ts-pattern"
import { Route, Switch, useLocation } from "wouter"

type MenuItem = Required<MenuProps>["items"][number]

export const System: FC<{}> = () => {
  const [selectedKeys, setSelectedKeys] = useState("operate-list")
  const [location, setLocation] = useLocation()
  const refresh = useSetAtom(resetScanAtom)

  useEffect(() => {
    match(location)
      .with(
        P.when((s) => s.match("function")),
        () => setSelectedKeys("function"),
      )
      .with(
        P.when((s) => s.match("camera")),
        () => setSelectedKeys("camera"),
      )
      .with(
        P.when((s) => s.match("reset-pwd")),
        () => setSelectedKeys("reset-pwd"),
      )
      .with(
        P.when((s) => s.match("other")),
        () => setSelectedKeys("other"),
      )
      .with(
        P.when((s) => s.match("instructions")),
        () => setSelectedKeys("instructions"),
      )
      .with(
        P.when((s) => s.match("contact-us")),
        () => setSelectedKeys("contact-us"),
      )
      .with(
        P.when((s) => s.match("data-manage")),
        () => setSelectedKeys("data-manage"),
      )
      .otherwise(() => {
        setSelectedKeys("operate-list")
      })
    return () => {
      refresh()
      message.destroy()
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
          defaultOpenKeys={["operate", "settings", "help"]}
          selectedKeys={[selectedKeys]}
          mode="inline"
          items={items}
        />
      </div>
      <div className={style.content}>
        <Switch>
          <Route path="/operate-list">
            <OperatorList />
          </Route>
          <Route path="/function">
            <SettingsFunction />
          </Route>
          <Route path="/camera">
            <SettingsCamera />
          </Route>
          <Route path="/reset-pwd">
            <SettingsResetPwd />
          </Route>
          <Route path="/other">
            <SettingsOther />
          </Route>
          <Route path="/instructions">
            <HelpInstructions />
          </Route>
          <Route path="/contact-us">
            <HelpContactUs />
          </Route>
          <Route path="/data-manage">
            <DataManage />
          </Route>
          <Route>
            <Page404 />
          </Route>
        </Switch>
      </div>
    </div>
  )
}
export function getItem(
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
  getItem("人员管理", "operate", <TeamOutlined />, [
    getItem("医生管理", "operate-list"),
  ]),
  getItem("设置", "settings", <SettingOutlined />, [
    getItem("功能设置", "function"),
    getItem("相机设置", "camera"),
    getItem("更改密码", "reset-pwd"),
    getItem("数据管理", "data-manage"),
    getItem("其他", "other"),
  ]),
  getItem("帮助", "help", <BulbOutlined />, [
    getItem("使用说明书", "instructions"),
    getItem("关于", "contact-us"),
  ]),
]
