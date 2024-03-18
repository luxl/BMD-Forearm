import ReactDOM from "react-dom/client"
import App from "./forearm-app"
import { Provider } from "jotai"
import { ErrorBoundary, FallbackProps } from "react-error-boundary"

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div role="alert">
      <h1>程序发生严重错误，记录该错误反馈给售后</h1>
      <div>{error.message}</div>
      <pre>{error.stack}</pre>
      <button onClick={resetErrorBoundary}>重试</button>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  // <React.StrictMode>
  <ErrorBoundary fallbackRender={ErrorFallback}>
    <Provider>
      <App />
    </Provider>
  </ErrorBoundary>,

  // </React.StrictMode>,
)
