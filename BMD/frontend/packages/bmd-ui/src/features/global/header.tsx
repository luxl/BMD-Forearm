import { operatorApiClient } from "@api/operator-api"
import { userApiClient } from "@api/user-api"
import UserIcon from "@assets/icons/global/user.svg"
import LogoImg from "@assets/imgs/logo.png"
import { IsLoginAtom, OperatorAtom, OperatorListAtom } from "@atoms/user-atom"
import { A, F, O, S, pipe } from "@mobily/ts-belt"
import style from "@styles/features/global/header.module.scss"
import {
  Dropdown,
  MenuProps,
  Modal,
  Tooltip,
  message,
  notification,
} from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai/react"
import { FC, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"
import { useLocation } from "wouter"
import { QuestionCircleFilled } from "@ant-design/icons"
import {
  ActivationStatusAtom,
  IsAdminAtom,
} from "@atoms/maintenance/maintenance-atom"
import { maintenanceApiClient } from "@api/maintenance-api"
import { PatientRegistration } from "@features/management/patient-registration"

export const Header: FC<{}> = () => {
  const [location, setLocation] = useLocation()
  const [api, contextHolder] = notification.useNotification()
  const [operator, setOperator] = useAtom(OperatorAtom)
  const [operatorList, setOperatorList] = useAtom(OperatorListAtom)
  const [menuItems, setMenuItems] = useState<MenuProps["items"]>([])
  const [open, setOpen] = useState(false)
  const setActivationStatus = useSetAtom(ActivationStatusAtom)
  const setAdminStatus = useSetAtom(IsAdminAtom)
  const [, setLoginState] = useAtom(IsLoginAtom)

  useEffect(() => {
    const getOperatorList = async () => {
      return await operatorApiClient.getOperatorList()
    }
    getOperatorList()
      .then((data) => {
        setOperatorList(data)
      })
      .catch((err) => console.log(err.message))
    const getActivationStatus = async () => {
      return maintenanceApiClient.getSettingOther()
    }
    getActivationStatus()
      .then(setActivationStatus)
      .catch((err) => console.log(err))
    // 判断是否为管理员，设置权限
    const checkAdmin = async () => {
      return userApiClient.checkAdmin(undefined)
    }
    checkAdmin()
      .then(() => {
        setAdminStatus(true)
      })
      .catch((err) => {
        setAdminStatus(false)
      })
  }, [])

  useEffect(() => {
    const itemChild = pipe(
      operatorList,
      A.flatMap((v) => {
        return {
          key: v.id,
          label: v.name + " - " + v.workId,
        }
      }),
      F.toMutable,
    )
    if (operatorList.length === 1 && operatorList[0]) {
      setOperator({
        id: operatorList[0].id,
        name: operatorList[0].name + "-" + operatorList[0].workId,
      })
    }
    if (operatorList.length === 0) {
      setOperator(null)
    }
    const list: MenuProps["items"] = [
      {
        key: "check-operator",
        label: operatorList.length > 0 ? "切换操作医师" : "暂无医师",
        children:
          itemChild.length > 0
            ? itemChild
            : [
                {
                  key: "add",
                  label: "添加医师",
                },
              ],
      },
      {
        type: "divider",
      },
      {
        key: "logout",
        label: (
          <div
            style={{ textAlign: "center" }}
            onClick={async () => {
              logout()
            }}
          >
            退出登录
          </div>
        ),
      },
    ]
    setMenuItems(list)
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
              setOperatorList([])
              setOperator(null)
              setLocation("/login", { replace: true })
              setLoginState(false)
            })
            .catch((err: any) => {
              console.log(err.message)
              message.error("退出登录失败 ")
            })
        } catch (err: any) {
          console.log(err.message)
        }
      })
  }

  const showOperator = useMemo(() => {
    let src = operator?.name || null
    if (src) {
      let index = src.search("-")
      let name = src.slice(0, index)
      return name
    }
    return ""
  }, [operator])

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
          <Tooltip
            title="返回首页"
            color={"white"}
            overlayInnerStyle={{
              color: "#333",
              fontSize: "1.6rem",
              padding: "0.8rem 2.4rem",
            }}
          >
            <img src={LogoImg} />
          </Tooltip>
        </div>
      </div>
      <div className={csn(style.right, "flex a-center")}>
        {location.search("/inspect/patient/") > -1 ? (
          <div className={style.patientAdd}>
            <PatientRegistration position={"inspect"} />
          </div>
        ) : (
          ""
        )}
        <div
          className={style.help}
          onClick={() => {
            // setOpen(true)
            setLocation("/system/instructions")
          }}
        >
          帮助
        </div>
        <div className={csn(style.user)}>
          <Dropdown
            trigger={["click"]}
            menu={{
              triggerSubMenuAction: "click",
              items: menuItems,
              selectable: true,
              selectedKeys: operator?.id ? [operator.id] : [],
              onSelect: (e) => {
                if (e.key === "add") {
                  setLocation("/system/operate-list")
                } else if (!e.selectedKeys.includes("logout")) {
                  setOperator({
                    id: e.selectedKeys[0] || "",
                    name: e.domEvent.currentTarget.innerText,
                  })
                }
              },
            }}
          >
            {operator?.id ? (
              <div className={style.userAvatar}>{showOperator}</div>
            ) : (
              <div className={style.userIcon}>
                <UserIcon />
              </div>
            )}
          </Dropdown>
        </div>
      </div>
    </div>
  )
}
