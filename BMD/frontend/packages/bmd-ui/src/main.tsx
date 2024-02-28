import ReactDOM from "react-dom/client"
import App from "./forearm-app"
import { Provider } from "jotai"

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  // <React.StrictMode>
  <Provider>
    <App />
  </Provider>,
  // </React.StrictMode>,
)
