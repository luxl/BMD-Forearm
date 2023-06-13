import {
  EyeInvisibleOutlined,
  EyeTwoTone,
  LockOutlined,
  PoweroffOutlined,
  UserOutlined,
} from "@ant-design/icons"
import loginImg from "@assets/imgs/login/login.jpg"
import style from "@styles/pages/login.module.scss"
import { Button, Input } from "antd"
import csn from "classnames"
import { FC, useState } from "react"
import { match } from 'ts-pattern'

export const Login: FC<{}> = () => {
  const [visible, setVisible] = useState(false)
  const [loadings, setLoadings] = useState<boolean>(false)
  const [name, setName] = useState("")
  const [psd, setPsd] = useState("")
  const [status, setStatus] = useState<"init" | "not-login" | "login">("init")

  const enterLoading = (loading: boolean) => {
    setLoadings(loading)
    match(status).with("not-login", () => { setLoadings(!loading) }).otherwise(() => { })
    setTimeout(() => {
      setLoadings(!loading)
    }, 5000)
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
              value={psd}
              onChange={e => setPsd(e.target.value)}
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
