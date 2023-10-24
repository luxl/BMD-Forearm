import { TeamOutlined, SettingOutlined, BulbOutlined } from "@ant-design/icons"
import { SelectedSystemTypeAtom, SystemType } from "@atoms/system/system-atom"
import { Page404 } from "@features/global/404"
import { SettingsDFunction } from "@features/system/settings-function"
import { OperatorList } from "@features/system/operator-list"
import { SettingsOther } from "@features/system/settings-other"
import style from "@styles/pages/system/system.module.scss"
import { Menu, MenuProps } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC } from "react"
import { Redirect, Route, Switch, useLocation } from "wouter"
import { HelpInstructions } from "@features/system/heip-instructions"
import { HelpContactUs } from "@features/system/heip-contact-us"

type MenuItem = Required<MenuProps>["items"][number]

export const System: FC<{}> = () => {
  const [openKeys, setOpenKeys] = useAtom(SelectedSystemTypeAtom)
  const [location, setLocation] = useLocation()

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <Menu
          className={style.menu}
          onClick={(e) => {
            setOpenKeys(e.key as SystemType)
            setLocation("/" + e.key)
          }}
          selectedKeys={[openKeys, "admin"]}
          defaultOpenKeys={[openKeys, "admin"]}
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
            <SettingsDFunction />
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
  getItem("人员管理", "operate", <TeamOutlined />, [
    getItem("医生管理", "operate-list"),
  ]),
  getItem("设置", "settings", <SettingOutlined />, [
    getItem("功能设置", "function"),
    getItem("其他", "other"),
  ]),
  getItem("帮助", "help", <BulbOutlined />, [
    getItem("使用说明书", "instructions"),
    getItem("联系我们", "contact-us"),
  ]),
]
