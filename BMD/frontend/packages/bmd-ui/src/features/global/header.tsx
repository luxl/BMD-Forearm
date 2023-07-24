import { operatorApiClient } from "@api/operator-api"
import { userApiClient } from "@api/user-api"
import HomeIcon from "@assets/icons/global/home.svg"
import UserIcon from "@assets/icons/global/user.svg"
import LogoImg from "@assets/imgs/logo.png"
import { OperatorAtom } from "@atoms/user-atom"
import { A, F, pipe } from "@mobily/ts-belt"
import { OperatorItem } from "@schema/operator/operator-schema"
import style from "@styles/features/global/header.module.scss"
import { Dropdown, MenuProps, message, notification } from "antd"
import csn from "classnames"
import { useAtom } from "jotai/react"
import { RESET } from "jotai/utils"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"
import { useLocation } from "wouter"

export const Header: FC<{}> = () => {
  const [location, setLocation] = useLocation()
  const [api, contextHolder] = notification.useNotification()
  const [operator, setOperator] = useAtom(OperatorAtom)
  const [operatorList, setOperatorList] = useState<OperatorItem[]>([])
  const [menuItems, setMenuItems] = useState<MenuProps["items"]>([])
  useEffect(() => {
    const list = async () => {
      return await operatorApiClient.getOperatorList()
    }
    list()
      .then(setOperatorList)
      .catch((err) => console.log(err.message))
  }, [])

  useEffect(() => {
    const itemChild = pipe(
      operatorList,
      A.flatMap((v) => {
        return {
          key: v.id,
          label: v.name,
        }
      }),
      F.toMutable,
    )
    const list: MenuProps["items"] = [
      {
        key: "check-operator",
        label: "切换操作医师",
        children: itemChild,
      },
      {
        type: "divider",
      },
      {
        key: "logout",
        label: (
          <div style={{ textAlign: "center" }} onClick={async () => logout()}>
            退出登录
          </div>
        ),
      },
    ]
    setMenuItems(list)
    if (itemChild.length === 1 && itemChild[0])
      setOperator({
        id: itemChild[0].key,
        name: itemChild[0].label || "",
      })
  }, [operatorList])

  const logout = async () => {
    match(location.search("/inspect/patient/") > -1)
      .with(true, () => {
        message.error("禁止跳转，请按照扫描步骤结束检查", 2000)
      })
      .otherwise(async () => {
        try {
          await userApiClient
            .logout(undefined)
            .then(() => {
              message.success("退出登录成功")
              setLocation("/login", { replace: true })
            })
            .catch((err: any) => {
              console.log(err.message)
              message.error("退出登录失败： " + err.message)
            })
        } catch (err: any) {
          console.log(err.message)
        }
      })
  }

  return (
    <div className={csn(style.main, "flex a-center j-between")}>
      <div className={csn(style.home, "flex a-center j-center")}>
        <div
          className={style.logo}
          onClick={(e) => {
            match(location.search("/inspect/patient/") > -1)
              .with(true, () => {
                message.error("禁止跳转，请按照扫描步骤结束检查")
              })
              .otherwise(() => {
                setLocation("/home")
              })
          }}
        >
          <img src={LogoImg} />
        </div>
      </div>
      <div className={style.user}>
        <Dropdown
          menu={{
            items: menuItems,
            selectable: true,
            selectedKeys: operator?.id ? [operator.id] : [],
            onSelect: (e) => {
              if (!e.selectedKeys.includes("logout"))
                setOperator({
                  id: e.selectedKeys[0] || "",
                  name: e.domEvent.currentTarget.innerText,
                })
            },
          }}
        >
          {operator?.id ? (
            <div className={style.userAvatar}>{operator.name}</div>
          ) : (
            <div className={style.userIcon}>
              <UserIcon />
            </div>
          )}
        </Dropdown>
      </div>
    </div>
  )
}
