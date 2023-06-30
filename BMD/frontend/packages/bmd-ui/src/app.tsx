import { Footer } from "@features/global/footer";
import { Header } from "@features/global/header";
import { Analysis } from "@pages/analysis/create-analysis";
import { Control } from "@pages/control";
import { Home } from "@pages/home";
import { CreateInspect, } from "@pages/inspect/create-inspect";
import { Inspect } from "@pages/inspect/inspect";
import { Login } from "@pages/login";
import { Maintenance } from "@pages/maintenance";
import { PatientList } from "@pages/management/patient-list";
import { Report } from "@pages/report/create-report";
import { System } from "@pages/system";
import { ConfigProvider } from "antd";
import { Locale } from "antd/es/locale";
import zhCN from "antd/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { Provider } from "jotai/react";
import { ReactElement, ReactNode, useState } from "react";
import { Redirect, Route, Switch } from "wouter";
import "./app.css";
import "./styles/global/app.scss";
import {AuthRoute} from "@features/auth-route/auth-route.tsx";
import {userApiClient} from "@api/user-api.ts";

dayjs.locale("zh");

const checkAuth = userApiClient.checkAuth(undefined)
const checkAdminAuth = userApiClient.checkAdmin(undefined)

function App() {
  const [locale, setLocal] = useState<Locale>(zhCN);
  const routes: {
    title: string,
    url: string
    isHeader: boolean
    component: ReactNode
  }[] = [
      {
        title: "首页",
        url: "/home",
        isHeader: true,
        component: <Home />
      },
      // {
      //   title: "登录",
      //   url: "/login",
      //   isHeader: false,
      //   component: <Login />
      // },
      {
        title: "数据管理",
        url: "/patient-list",
        isHeader: true,
        component: <PatientList />
      },
      {
        title: "设备控制",
        url: "/control",
        isHeader: true,
        component: <Control />
      },
      {
        title: "系统设置",
        url: "/system",
        isHeader: true,
        component: <System />
      },
      // {
      //   title: "维护检查",
      //   url: "/maintenance",
      //   isHeader: true,
      //   component: <Maintenance />
      // },
    ]
  const list: {
    title: string,
    url: string,
    component: (params: any) => ReactElement
  }[] = [
      {
        title: "新建检查",
        url: "/inspect/create-patient/:patientId",
        component: (params) => (
          <div className="app-content">
            <Header />
            <CreateInspect
              patientId={params.patientId}
            />
          </div>
        )
      },
      {
        title: "开始检查",
        url: "/inspect/study/:studyId/protocol/:protocolId",
        component: (params) => (
          <div className="app-content">
            <Header />
            <Inspect
              studyId={params.studyId}
              protocolId={params.protocolId}
            />
          </div>
        )
      },
      {
        title: "查看分析",
        url: "/analysis/:studyId",
        component: (params) => (
          <div className="app-content">
            <Header />
            <Analysis
              studyId={params.studyId}
            />
          </div>
        )
      },
      {
        title: "创建报告",
        url: "/report/:studyId",
        component: (params) => (
          <div className="app-content">
            <Header />
            <Report
              studyId={params.studyId}
            />
          </div>
        )
      },
    ]
  return (
    <ConfigProvider locale={locale} theme={{ token }}>
      <Provider>
        <Switch>
          <Route path={"/login"}>
            <Login/>
          </Route>
          <AuthRoute path={"/home"} authMethod={checkAuth}>
            <Home/>
          </AuthRoute>
          <AuthRoute path={"/patient-list"} authMethod={checkAuth}>
            <Home/>
          </AuthRoute>
          <AuthRoute path={"/control"} authMethod={checkAuth}>
            <Home/>
          </AuthRoute>
          <AuthRoute path={"/maintenance"} authMethod={userApiClient.checkAdmin(undefined)}>
            <Maintenance/>
          </AuthRoute>
          <AuthRoute path={"system"} authMethod={checkAuth}>
            <System/>
          </AuthRoute>
          {/*{routes.map((v, k) => {*/}
          {/*  return (<AuthRoute path={v.url} key={k} authMethod={userApiClient.checkAuth(undefined)}>*/}
          {/*    {v.isHeader ?*/}
          {/*      (<div className="app-content">*/}
          {/*        <Header />*/}
          {/*        {v.component}*/}
          {/*      </div>)*/}
          {/*      : v.component}*/}
          {/*  </AuthRoute>)*/}
          {/*})}*/}
          {list.map((v, i) => {
            return <Route path={v.url} key={i}>
              {v.component}
            </Route>
          })}

          {/*<Route path={"/"}>*/}
          {/*  <Redirect to={"/home"}></Redirect>*/}
          {/*</Route>*/}
          <Route>
            <Redirect to={"/home"}></Redirect>
          </Route>
        </Switch>
        <Footer />
      </Provider>
    </ConfigProvider>
  );
}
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
export default App;
