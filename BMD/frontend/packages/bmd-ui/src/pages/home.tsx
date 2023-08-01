import { ExclamationCircleOutlined } from "@ant-design/icons"
import { operatorApiClient } from "@api/operator-api"
import { userApiClient } from "@api/user-api"
import DeviceIcon from "@assets/icons/home/device.svg"
import InspectIcon from "@assets/icons/home/inspect.svg"
import MaintenanceIcon from "@assets/icons/home/maintenance.svg"
import SystemIcon from "@assets/icons/home/system.svg"
import { OperatorListAtom } from "@atoms/user-atom"
import style from "@styles/pages/home.module.scss"
import { Popover } from "antd"
import csn from "classnames"
import { useSetAtom } from "jotai"
import { FC, ReactNode, useEffect, useState } from "react"
import { useLocation } from "wouter"

interface Item {
  key: string
  icon: ReactNode
  name: string
  detail: string
  disabled: boolean
  hasFault: boolean //发生故障
  url: string
}
const initList: Item[] = [
  {
    key: "device",
    icon: <DeviceIcon />,
    name: "设备控制",
    detail: "机械测试、X射线检测、模体校准",
    disabled: false,
    hasFault: false,
    url: "/control",
  },
  {
    key: "maintenance",
    icon: <MaintenanceIcon />,
    name: "患者检查",
    detail: "数据管理、检查扫描、影像分析",
    disabled: false,
    hasFault: false,
    url: "/patient-list",
  },
  {
    key: "inspect",
    icon: <InspectIcon />,
    name: "维护检查",
    detail: "事件日志、设备维护、故障维修",
    disabled: true,
    hasFault: false,
    url: "/maintenance",
  },
  {
    key: "system",
    icon: <SystemIcon />,
    name: "系统设置",
    detail: "用户管理、功能选项、偏好设置",
    disabled: false,
    hasFault: false,
    url: "/system",
  },
]
export const Home: FC<{}> = () => {
  const [list, setList] = useState(initList)
  const [_, setLocation] = useLocation()
  const setOperatorList = useSetAtom(OperatorListAtom)

  useEffect(() => {
    // 判断是否为管理员，设置权限
    const checkAdmin = async () => {
      return userApiClient.checkAdmin(undefined)
    }
    checkAdmin()
      .then(() => {
        list[2]!.disabled = false
        setList([...list])
      })
      .catch((err) => console.log("您不是管理员"))
    // 获取医师列表
    const operatorList = async () => {
      return await operatorApiClient.getOperatorList()
    }
    operatorList()
      .then(setOperatorList)
      .catch((err) => console.log(err.message))
  }, [])

  return (
    <div className={style.main}>
      <div className={csn(style.list, "flex a-center wrap")}>
        {list.map((v) => {
          return (
            <div className={csn(style.item)} key={v.key}>
              <Popover title={v.disabled ? "您没有权限" : ""}>
                <div className={v.disabled ? style.mask : "hidden"}></div>
              </Popover>
              <div
                className={csn(style.box, v.disabled ? style.disabled : "")}
                onClick={() => {
                  if (v.disabled) return
                  setLocation(v.url)
                }}
              >
                <div className={style.icon}>{v.icon}</div>
                <div className={style.title}>{v.name}</div>
                {v.hasFault ? (
                  <div className={style.detail}>
                    <div className={csn("flex a-center", style.failed)}>
                      <ExclamationCircleOutlined />
                      <div className={style.desc}>
                        请联系售后工程师进行设备检测
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={style.detail}>{v.detail}</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
