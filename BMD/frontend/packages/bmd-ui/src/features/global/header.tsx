import { userApiClient } from "@api/user-api"
import HomeIcon from "@assets/icons/global/home.svg"
import UserIcon from "@assets/icons/global/user.svg"
import LogoImg from "@assets/imgs/logo.png"
import { userInfoAtom } from "@atoms/user-atom"
import style from "@styles/features/global/header.module.scss"
import { Dropdown, MenuProps, message, notification } from "antd"
import csn from "classnames"
import { useAtom } from "jotai/react"
import { RESET } from "jotai/utils"
import { FC } from "react"
import { match } from "ts-pattern"
import { useLocation } from "wouter"


export const Header: FC<{}> = () => {
  const [location, setLocation] = useLocation()
  const [userInfo, setUserInfo] = useAtom(userInfoAtom)
  const [api, contextHolder] = notification.useNotification();

  const items: MenuProps['items'] = [
    {
      key: '1',
      label: (
        <div onClick={async () => {
          match(location.search("/inspect/study/") > -1)
            .with(true, () => {
              message.error("禁止跳转，请按照扫描步骤结束检查", 2000)
            })
            .otherwise(async () => {
              try {
                await userApiClient.logout(undefined).then(() => {
                  message.success("退出登录成功")
                  setUserInfo(RESET)
                  setLocation("/login")
                }).catch((err: any) => {
                  console.log(err.message)
                  message.error("退出登录失败： " + err.message)
                })
              } catch (err: any) {
                console.log(err.message)
              }
            })

        }}>
          退出登录
        </div>
      ),
    },
  ];
  return <div className={csn(style.main, "flex a-center j-between")}>
    <div className={csn(style.home, "flex a-center j-center")}>
      <div className={style.logo}>
        <img src={LogoImg} />
      </div>
      <div className={style.icon}>
        <div onClick={() => {
          match(location.search("/inspect/study/") > -1)
            .with(true, () => {
              message.error("禁止跳转，请按照扫描步骤结束检查")
            })
            .otherwise(() => {
              setLocation("/")
            })
        }}>
          <HomeIcon />
        </div>
      </div>
    </div>
    <div className={style.user}>
      <Dropdown menu={{ items }} >
        <UserIcon />
      </Dropdown>
    </div>
  </div>
}