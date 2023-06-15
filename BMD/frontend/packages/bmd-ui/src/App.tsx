import zhCN from "antd/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { useState } from "react";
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

dayjs.locale("zh");
function App() {
  const [locale, setLocal] = useState<Locale>(zhCN);

  return (
    <ConfigProvider locale={locale} theme={{ token }}>
      <Provider>
        <Switch>
          <Route path={"/login"}>
            <Login />
          </Route>
          <Route path={"/"}>
            <Home />
          </Route>
          <Route path={"/patient-list"}>
            <div className="app-content">
              <Header />
              <PatientList />
            </div>
          </Route>
          <Route path={"/analysis"}>
            <div className="app-content">
              <Header />
              <Analysis />
            </div>
          </Route>
          <Route path={"/report"}>
            <div className="app-content">
              <Header />
              <Report />
            </div>
          </Route>
          <Route path={"/inspect"}>
            <div className="app-content">
              <Header />
              <Inspect />
            </div>
          </Route>
          <Header />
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
