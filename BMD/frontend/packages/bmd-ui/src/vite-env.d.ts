/// <reference types="vite/client" />
declare global {
  interface Window {
    chrome: Chrome
  }

  interface Chrome {
    webview: WebView2
  }

  interface WebView2 {
    postMessage: (message: any) => void
    addEventListener: (
      type: string,
      listener: (e: MessageEvent) => void,
    ) => void
  }
}

export {}
