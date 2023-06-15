import zhCN from "antd/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { ReactNode, useState } from "react";
import "./app.css";
import "./styles/global/app.scss";
import { ConfigProvider } from "antd";
import { Provider } from "jotai/react";
import { Redirect, Route, Switch } from "wouter";
import { Login } from "@pages/login";
import { Locale } from "antd/es/locale";
import { Footer } from "@features/global/footer";
import { Header } from "@features/global/header";
import { Home } from "@pages/home";
import { PatientList } from "@pages/management/patient-list";
import { Report } from "@pages/report/create-report";
import { Analysis } from "@pages/analysis/create-analysis";
import { Inspect } from "@pages/inspect/create-inspect";
import { boolean } from "zod";
import { A } from "@mobily/ts-belt";

dayjs.locale("zh");
function App() {
  const [locale, setLocal] = useState<Locale>(zhCN);
  const routes: {
    title: string,
    url: string
    isHeader: boolean
    useParam: boolean
    component: ReactNode
  }[] = [
      {
        title: "首页",
        url: "/",
        isHeader: true,
        useParam: false,
        component: <Home />
      },
      {
        title: "登录",
        url: "/login",
        isHeader: false,
        useParam: false,
        component: <Login />
      },
      {
        title: "数据管理",
        url: "/patient-list",
        isHeader: true,
        useParam: false,
        component: <PatientList />
      },
      {
        title: "分析",
        url: "/analysis",
        isHeader: true,
        useParam: false,
        component: <Analysis />
      },
      {
        title: "报告",
        url: "/report",
        isHeader: true,
        useParam: false,
        component: <Report />
      },
      {
        title: "检查",
        url: "/inspect",
        isHeader: true,
        useParam: false,
        component: <Inspect />
      },
    ]

  return (
    <ConfigProvider locale={locale} theme={{ token }}>
      <Provider>
        <Switch>
          {routes.map((v, k) => {
            return (<Route path={v.url} key={k}>
              {v.isHeader ? <div className="app-content">
                <Header />
                {v.component}
              </div> : v.component}
            </Route>)
          })}
          {/* <Route path={"/analysis/:analysisId/study/:studyId/renal/:scanId"}>
              {(params) => (
                <RenalAnalysis
                  analysisId={params.analysisId!}
                  studyId={params.studyId!}
                  scanId={params.scanId!}
                />
              )}
            </Route> */}
          <Route path={"/"}>
            <Redirect to={"/"}></Redirect>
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
