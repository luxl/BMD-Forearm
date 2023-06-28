import { FC, ReactNode, useEffect, useState } from "react";
import style from "@styles/pages/home.module.scss"
import csn from "classnames"
import DeviceIcon from "@assets/icons/home/device.svg"
import MaintenanceIcon from "@assets/icons/home/maintenance.svg"
import SystemIcon from "@assets/icons/home/system.svg"
import InspectIcon from "@assets/icons/home/inspect.svg"
import { useLocation } from "wouter";
import { useAtom, useAtomValue } from "jotai/react";
import { userInfoAtom } from "@atoms/user-atom";
import { match } from "ts-pattern";
import { A, pipe } from "@mobily/ts-belt";
import { Popover } from "antd";

interface Item {
  key: string
  icon: ReactNode,
  name: string
  detail: string
  disabled: boolean
  url: string
}
const initList: Item[] = [
  {
    key: "device",
    icon: <DeviceIcon />,
    name: "设备控制",
    detail: "机械测试、X射线检测、模体校准",
    disabled: false,
    url: "/control"
  },
  {
    key: "maintenance",
    icon: <MaintenanceIcon />,
    name: "患者检查",
    detail: "数据管理、检查扫描、影像分析",
    disabled: false,
    url: "/patient-list"
  },
  {
    key: "inspect",
    icon: <InspectIcon />,
    name: "维护检查",
    detail: "事件日志、设备维护、故障维修",
    disabled: true,
    url: "/maintenance"
  },
  {
    key: "system",
    icon: <SystemIcon />,
    name: "系统设置",
    detail: "用户管理、功能选项、偏好设置",
    disabled: false,
    url: "/system"
  },
]
export const Home: FC<{}> = () => {
  const [list, setList] = useState(initList)
  const [location, setLocation] = useLocation();
  const userInfo = useAtomValue(userInfoAtom)

  useEffect(() => {
    // 是否登录
    // const isExit = pipe(
    //   userInfo,
    //   A.isNotEmpty,
    // )
    // match(isExit).with(false, () => {
    //   setLocation("/login")
    // }).otherwise(() => "")

    // 判断是否为管理员，设置权限
    match(
      pipe(
        userInfo,
        A.filter(s => s === "Admin"),
        A.isNotEmpty
      )
    ).with(true, () => {
      list[2]!.disabled = false
      setList([...list])
    }).otherwise(() => { })
  }, [userInfo])


  return <div className={style.main}>
    <div className={csn(style.list, "flex a-center wrap")}>
      {list.map((v) => {
        return (<div className={csn(style.item)} key={v.key}>
          <Popover title={v.disabled ? "您没有权限" : ""} >
            <div className={v.disabled ? style.mask : "hidden"}></div>
          </Popover>
          <div className={csn(style.box, v.disabled ? style.disabled : "")} onClick={() => {
            if (v.disabled) return
            setLocation(v.url)
          }}>
            <div className={style.icon}>{v.icon}</div>
            <div className={style.title}>{v.name}</div>
            <div className={style.detail}>{v.detail}</div>
          </div>
        </div>)
      })}

    </div>
  </div>
}