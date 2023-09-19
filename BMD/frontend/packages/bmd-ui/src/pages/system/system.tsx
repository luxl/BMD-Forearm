import { AppstoreOutlined, UserOutlined } from "@ant-design/icons"
import { SelectedSystemTypeAtom, SystemType } from "@atoms/system/system-atom"
import { Page404 } from "@features/global/404"
import { AddAdmin } from "@features/system/add-admin"
import { AddOperator } from "@features/system/add-operator"
import style from "@styles/pages/system/system.module.scss"
import { Menu, MenuProps } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC } from "react"
import { Redirect, Route, Switch, useLocation } from "wouter"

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
          <Route path="/add-admin">
            <AddAdmin />
          </Route>
          <Route path="/add-operate">
            <AddOperator />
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
  getItem("用户管理", "admin", <AppstoreOutlined />, [
    getItem("添加用户", "add-admin"),
  ]),
  getItem("医师管理", "operate", <UserOutlined />, [
    getItem("添加医师", "add-operate"),
  ]),
]
