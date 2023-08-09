import { operatorApiClient } from "@api/operator-api"
import { userApiClient } from "@api/user-api"
import UserIcon from "@assets/icons/global/user.svg"
import LogoImg from "@assets/imgs/logo.png"
import { OperatorAtom, OperatorListAtom } from "@atoms/user-atom"
import { A, F, pipe } from "@mobily/ts-belt"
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
import { useAtom, useAtomValue } from "jotai/react"
import { FC, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"
import { useLocation } from "wouter"
import { QuestionCircleFilled } from "@ant-design/icons"

export const Header: FC<{}> = () => {
  const [location, setLocation] = useLocation()
  const [api, contextHolder] = notification.useNotification()
  const [operator, setOperator] = useAtom(OperatorAtom)
  const [operatorList, setOperatorList] = useAtom(OperatorListAtom)
  const [menuItems, setMenuItems] = useState<MenuProps["items"]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (operatorList.length > 0) return
    // 获取医师列表
    const getOperatorList = async () => {
      return await operatorApiClient.getOperatorList()
    }
    getOperatorList()
      .then(setOperatorList)
      .catch((err) => console.log(err.message))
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

  const showOperator = useMemo(() => {
    let src = operator?.name
    if (src) {
      let index = src.search("-")
      let name = src.slice(0, index)
      return name
    }
    return ""
  }, [operator?.name])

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
            overlayInnerStyle={{ color: "#333" }}
          >
            <img src={LogoImg} />
          </Tooltip>
        </div>
      </div>
      <div className={csn(style.right, "flex a-center")}>
        <div className={style.help} onClick={() => setOpen(true)}>
          <Tooltip
            title="帮助"
            color={"white"}
            overlayInnerStyle={{ color: "#333" }}
          >
            <QuestionCircleFilled />
          </Tooltip>
        </div>
        <div className={csn(style.user)}>
          <Dropdown
            menu={{
              items: menuItems,
              selectable: true,
              selectedKeys: operator?.id ? [operator.id] : [],
              onSelect: (e) => {
                if (!e.selectedKeys.includes("logout")) {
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
      <Modal
        title="英纳瑞骨密度仪使用明书"
        width={"80vw"}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => {
          setOpen(false)
        }}
        maskClosable={false}
        footer={false}
      >
        <div className={style.modal}>
          <pre>
            <div>1、使用用户名和密码登录，如果忘记密码，请联系管理员</div>
            <div>2、登录成功可选择当前诊断医师</div>
            <div>3、</div>
            <div>4、</div>
            <div>5、</div>
            <div>6、</div>
          </pre>
        </div>
      </Modal>
    </div>
  )
}
