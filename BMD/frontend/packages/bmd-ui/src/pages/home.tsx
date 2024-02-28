import { ExclamationCircleOutlined } from "@ant-design/icons"
import { userApiClient } from "@api/user-api"
import DeviceIcon from "@assets/icons/home/device.svg"
import InspectIcon from "@assets/icons/home/inspect.svg"
import MaintenanceIcon from "@assets/icons/home/maintenance.svg"
import SystemIcon from "@assets/icons/home/system.svg"
import { OperatorAtom } from "@atoms/user-atom"
import { D, pipe } from "@mobily/ts-belt"
import style from "@styles/pages/home.module.scss"
import { Popover, message } from "antd"
import csn from "classnames"
import { useAtomValue } from "jotai"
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
    key: "patient-inspect",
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
    url: "/maintenance/software",
  },
  {
    key: "system",
    icon: <SystemIcon />,
    name: "系统设置",
    detail: "用户管理、功能选项、偏好设置",
    disabled: false,
    hasFault: false,
    url: "/system/operate-list",
  },
]
export const Home: FC<{}> = () => {
  const [list, setList] = useState(initList)
  const [_, setLocation] = useLocation()
  const operator = useAtomValue(OperatorAtom)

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
      .catch((err) => {
        // console.log("您不是管理员")
        list[2]!.disabled = true
        setList([...list])
      })
    return () => {
      message.destroy()
    }
  }, [])

  return (
    <div className={style.main}>
      <div className={csn(style.list, "flex a-center wrap")}>
        {list.map((v) => {
          return (
            <div className={csn(style.item)} key={v.key}>
              <Popover
                title={
                  v.disabled ? (
                    <div style={{ textAlign: "center" }}>您没有权限</div>
                  ) : (
                    ""
                  )
                }
              >
                <div className={v.disabled ? style.mask : "hidden"}></div>
              </Popover>
              <div
                className={csn(style.box, v.disabled ? style.disabled : "")}
                onClick={() => {
                  if (v.disabled) return
                  if (v.key === "patient-inspect" && operator === null) {
                    message.info({
                      content: "请点击右上角用户图标选择医生",
                      duration: 5,
                    })
                  } else {
                    setLocation(v.url)
                  }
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
