import { userApiClient } from "@api/user-api.ts"
import { IsLoginAtom } from "@atoms/user-atom"
import { AuthRoute } from "@features/auth-route/auth-route.tsx"
import { Footer } from "@features/global/footer"
import { Header } from "@features/global/header"
import { Analysis } from "@pages/analysis/analysis"
import { Control } from "@pages/control/control"
import { CornerstoneView } from "@pages/devlop/cornerstone-demo/cornerstone-view.tsx"
import { ImagePlayground } from "@pages/devlop/image-playground"
import { Juice } from "@pages/devlop/juice"
import { Home } from "@pages/home"
import { CreateInspect } from "@pages/inspect/create-inspect"
import { Inspect } from "@pages/inspect/inspect"
import { Login } from "@pages/login"
import { Maintenance } from "@pages/maintenance/maintenance"
import { PatientList } from "@pages/management/patient-list"
import { Report } from "@pages/report/create-report"
import { System } from "@pages/system/system"
import { ConfigProvider, message } from "antd"
import { Locale } from "antd/es/locale"
import zhCN from "antd/locale/zh_CN"
import dayjs from "dayjs"
import "dayjs/locale/zh-cn"
import { useAtom } from "jotai/react"
import { ReactElement, useEffect, useRef, useState } from "react"
import {
  useDebounce,
  useEventListener,
  useInterval,
  useTimeout,
} from "usehooks-ts"
import { Redirect, Route, Router, Switch, useLocation, useRoute } from "wouter"
import "./app.css"
import "./styles/global/app.scss"

dayjs.locale("zh")

declare global {
  interface DocumentEventMap {
    "my-custom-event": CustomEvent<{ exampleArg: string }>
  }
}

const checkAuth = () => userApiClient.checkAuth(undefined)
const checkAdminAuth = () => userApiClient.checkAdmin(undefined)

const routes: {
  title: string
  url: string
  component: (params: any) => ReactElement
}[] = [
  {
    title: "首页",
    url: "/",
    component: () => <Home />,
  },
  {
    title: "首页",
    url: "/home",
    component: () => <Home />,
  },
  {
    title: "数据管理",
    url: "/patient-list",
    component: () => <PatientList />,
  },
  {
    title: "设备控制",
    url: "/control",
    component: () => <Control />,
  },
  {
    title: "新建检查",
    url: "/inspect/create-patient/:patientId",
    component: (params) => (
      <div className="app-content">
        <CreateInspect patientId={params.patientId} />
      </div>
    ),
  },
  {
    title: "开始检查",
    url: "/inspect/patient/:patientId/study/:studyId/protocol/:protocolId",
    component: (params) => (
      <div className="app-content">
        <Inspect
          patientId={params.patientId}
          studyId={params.studyId}
          protocolId={params.protocolId}
        />
      </div>
    ),
  },
  {
    title: "查看分析",
    url: "/analysis/patient/:patientId/study/:studyId/protocol/:protocolId",
    component: (params) => (
      <div className="app-content">
        <Analysis
          patientId={params.patientId}
          studyId={params.studyId}
          protocolId={params.protocolId}
        />
      </div>
    ),
  },
  {
    title: "创建报告",
    url: "/report/:studyId",
    component: (params) => (
      <div className="app-content">
        <Report studyId={params.studyId} />
      </div>
    ),
  },
  {
    title: "juice test",
    url: "/develop/juice",
    component: (params) => (
      <div className="app-content">
        <Juice />
      </div>
    ),
  },
  {
    title: "cornerstone test",
    url: "/develop/cornerstone/:scanId",
    component: (params) => (
      <div className="app-content">
        <CornerstoneView scanId={params.scanId} />
      </div>
    ),
  },
  {
    title: "image playground",
    url: "/develop/image",
    component: (params) => (
      <div className="app-content">
        <ImagePlayground></ImagePlayground>
      </div>
    ),
  },
]

function App() {
  const [locale, setLocal] = useState<Locale>(zhCN)
  const [isLoginPage] = useRoute("/login")
  const buttonRef = useRef<HTMLDivElement>(null)
  const [location, setLocation] = useLocation()
  const [isLogin, setIsLogin] = useAtom(IsLoginAtom)
  const [count, setCount] = useState(0)
  const [delay, setDelay] = useState<number>(1000)
  const [isPlaying, setPlaying] = useState<boolean>(true)

  const MAX_TIME = 1 * 60 * 60

  useInterval(
    () => {
      setCount(count + 1)
      if (count > MAX_TIME) {
        if (isLogin) {
          logout()
          setPlaying(false)
        }
      }
    },
    isPlaying ? delay : null,
  )

  useEffect(() => {
    if (isLogin) {
      setPlaying(true)
    }
    return () => {
      setPlaying(false)
    }
  }, [isLogin])

  const onCountChange = () => {
    setCount(0)
  }

  useEventListener("scroll", onCountChange)
  useEventListener("click", () => onCountChange(), buttonRef)
  useEventListener("keydown", onCountChange)
  useEventListener("wheel", onCountChange)
  useEventListener("mousemove", onCountChange)

  const logout = async () => {
    try {
      await userApiClient
        .logout(undefined)
        .then(() => {
          message.info("您1小时内未有任何操作，已退出登陆状态", 5)
          setLocation("/login", { replace: true })
          setIsLogin(false)
        })
        .catch((err: any) => {
          console.log(err.message)
          message.error("退出登录失败 ")
        })
    } catch (err: any) {
      console.log(err.message)
    }
  }

  return (
    <ConfigProvider locale={locale} theme={{ token }}>
      <div ref={buttonRef}>
        {isLoginPage ? null : <Header />}
        <Switch>
          <Route path={"/login"}>
            <Login />
          </Route>
          {routes.map((v, k) => {
            return (
              <AuthRoute path={v.url} key={k} authMethod={checkAuth}>
                {v.component}
              </AuthRoute>
            )
          })}
          {/* 系统设置 */}
          <Route path="/system/:any*">
            <Router base="/system" key="system">
              <System />
            </Router>
          </Route>
          {/* 维护检查 */}
          <Route path="/maintenance/:any*">
            <Router base="/maintenance" key="maintenance">
              <Maintenance />
            </Router>
          </Route>
          <Route>
            <Redirect to={"/home"}></Redirect>
          </Route>
        </Switch>
        <Footer />
      </div>
    </ConfigProvider>
  )
}
message.config({
  top: 100,
  duration: 2,
  maxCount: 3,
  rtl: true,
  prefixCls: "my-message",
})
const token = {
  borderRadius: 3,
  colorPrimaryBg: "#d8e6d8",
  colorPrimaryBgHover: "#ccd9cc",
  colorPrimaryBorder: "#b6ccb7",
  colorPrimaryBorderHover: "#8cbf91",
  colorPrimaryHover: "#66b370",
  colorPrimary: "#44a755",
  colorPrimaryActive: "#2e803e",
  colorPrimaryTextHover: "#66b370",
  colorPrimaryText: "#44a755",
  colorPrimaryTextActive: "#2e803e",
  colorInfoBg: "#d8e6d8",
  colorInfoBgHover: "#ccd9cc",
  colorInfoBorder: "#b6ccb7",
  colorInfoBorderHover: "#8cbf91",
  colorInfoHover: "#8cbf91",
  colorInfo: "#44a755",
  colorInfoActive: "#2e803e",
  colorInfoTextHover: "#66b370",
  colorInfoText: "#44a755",
  colorInfoTextActive: "#2e803e",
}
export default App
