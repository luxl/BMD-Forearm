import {
  EyeInvisibleOutlined,
  EyeTwoTone,
  LockOutlined,
  PoweroffOutlined,
  UserOutlined,
} from "@ant-design/icons"
import { userApiClient } from "@api/user-api"
import loginImg from "@assets/imgs/login/login.png"
import { userInfoAtom } from "@atoms/user-atom"
import style from "@styles/pages/login.module.scss"
import { Button, Input, message } from "antd"
import csn from "classnames"
import { useSetAtom } from "jotai/react"
import { FC, useState } from "react"
import { match } from 'ts-pattern'

// default use info
// user: Admin
// pwd: Admin123!
export const Login: FC<{}> = () => {
  const [visible, setVisible] = useState(false)
  const [loadings, setLoadings] = useState<boolean>(false)
  const [name, setName] = useState("")
  const [pwd, setPwd] = useState("")
  const setUserInfo = useSetAtom(userInfoAtom)

  const enterLoading = (loading: boolean) => {
    if (!name) return message.info("请输入用户名")
    if (!pwd) return message.info("请输入密码")
    setLoadings(loading)
    const login = async () => {
      return await userApiClient.login({ name, pwd })
    }
    login().then(data => {
      setUserInfo(data)
      message.success("登录成功")
    }).catch(err => {
      setTimeout(() => {
        message.error("登录失败： " + err.message)
        setLoadings(!loading)
      }, 2000)
    })
  }

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.img}>
        <img src={loginImg} />
      </div>
      <div className={style.table}>
        <div className={style.box}>
          <div className={style.theme}>欢迎使用英纳瑞骨密度仪</div>
          <div className={style.item}>
            <div className={style.title}>用户名</div>
            <Input
              className={style.input}
              placeholder="请输入内容"
              prefix={<UserOutlined />}
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          <div className={style.item}>
            <div className={style.title}>密码</div>
            <Input.Password className={style.input}
              placeholder="请输入密码"
              prefix={<LockOutlined />}
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
              onClick={() => setVisible(!visible)}
              value={pwd}
              onChange={e => setPwd(e.target.value)}
            />
          </div>
          <div className={style.item}>
            <Button
              className={style.btn}
              type="primary"
              size="large"
              icon={<PoweroffOutlined />}
              loading={loadings}
              onClick={() => enterLoading(true)}
            >
              登录
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
