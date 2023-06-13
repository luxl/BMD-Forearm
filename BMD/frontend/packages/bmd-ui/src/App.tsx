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

dayjs.locale("zh");
function App() {
  const [locale, setLocal] = useState<Locale>(zhCN);

  return (
    <ConfigProvider locale={locale}>
      <Provider>
        <Switch>
          <Route path={"/login"}>
            <Login />
          </Route>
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
            <Redirect to={"/index"}></Redirect>
          </Route>
        </Switch>
        <Footer />
      </Provider>
    </ConfigProvider>
  );
}

export default App;
