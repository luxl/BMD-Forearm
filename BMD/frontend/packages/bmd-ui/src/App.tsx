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

dayjs.locale("zh");
function App() {
  const [locale, setLocal] = useState<Locale>(zhCN);

  return (
    <ConfigProvider locale={locale} theme={{
      token: {
        borderRadius: 3,
        colorPrimaryBg: "#e6f4ff",
        colorPrimaryBgHover: "#a3d3ff",
        colorPrimaryBorder: "#7abaff",
        colorPrimaryBorderHover: "#4e98f2",
        colorPrimaryHover: "#2575e6",
        colorPrimary: "#0052d9",
        colorPrimaryActive: "#003eb3",
        colorPrimaryTextHover: "#2575e6",
        colorPrimaryText: "#0052d9",
        colorPrimaryTextActive: "#003eb3",
        colorInfoBg: "#e6f4ff",
        colorInfoBgHover: "#a3d3ff",
        colorInfoBorder: "#7abaff",
        colorInfoBorderHover: "#4e98f2",
        colorInfoHover: "#4e98f2",
        colorInfo: "#0052d9",
        colorInfoActive: "#003eb3",
        colorInfoTextHover: "#2575e6",
        colorInfoText: "#0052d9",
        colorInfoTextActive: "#003eb3",
      }
    }}>
      <Provider>
        <Switch>
          <Route path={"/login"}>
            <Login />
          </Route>
          <Route path={"/"}>
            <Home />
          </Route>
          <Route path={"/patient-list"}>
            <Header />
            <PatientList />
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

export default App;
