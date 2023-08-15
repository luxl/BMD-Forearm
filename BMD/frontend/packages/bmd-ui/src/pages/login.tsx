import {
  EyeInvisibleOutlined,
  EyeTwoTone,
  LockOutlined,
  PoweroffOutlined,
  UserOutlined,
} from "@ant-design/icons"
import { operatorApiClient } from "@api/operator-api"
import { userApiClient } from "@api/user-api"
import loginImg from "@assets/imgs/login/login.png"
import { sleep } from "@atoms/patient/patient-atom"
import { OperatorListAtom } from "@atoms/user-atom"
import style from "@styles/pages/login.module.scss"
import { Button, Input, message } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { useLocation } from "wouter"

export const Login: FC<{}> = () => {
  const [visible, setVisible] = useState(false)
  const [loadings, setLoadings] = useState<boolean>(false)
  // TODO default
  const [name, setName] = useState("Admin")
  const [pwd, setPwd] = useState("Admin123!")
  const [location, setLocation] = useLocation()
  const [operatorList, setOperatorList] = useAtom(OperatorListAtom)

  useEffect(() => {
    userApiClient
      .checkAuth(undefined)
      .then(() => {
        message.info("已登录，需要使用其他用户，请先注销")
        setLocation("/home")
      })
      .catch()
  }, [setLocation])

  useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    // if (query.has("auth-failed")) {
    //   message.error("登陆过期，请重新登陆")
    // }
  }, [])

  const enterLoading = (loading: boolean) => {
    if (!name) return message.info("请输入用户名")
    if (!pwd) return message.info("请输入密码")
    setLoadings(loading)
    const login = async () => {
      await sleep(0.2)
      return await userApiClient.login({
        userName: name,
        password: pwd,
        rememberMe: false,
      })
    }
    login()
      .then((data) => {
        getOperators()
        message.success("登录成功")
        console.log(document.referrer)
        setLocation(
          document.referrer.includes("login") || document.referrer === ""
            ? "/home"
            : document.referrer,
        )
        setLoadings(!loading)
      })
      .catch((err) => {
        setTimeout(() => {
          message.error("登录失败：请检查用户名或密码是否正确")
          setLoadings(!loading)
        }, 0.3)
      })
  }

  const getOperators = () => {
    if (operatorList.length > 0) return
    // 获取医师列表
    const getOperatorList = async () => {
      return await operatorApiClient.getOperatorList()
    }
    getOperatorList()
      .then(setOperatorList)
      .catch((err) => console.log(err.message))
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
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className={style.item}>
            <div className={style.title}>密码</div>
            <Input.Password
              className={style.input}
              placeholder="请输入密码"
              prefix={<LockOutlined />}
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
              onClick={() => setVisible(!visible)}
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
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
