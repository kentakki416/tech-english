import { openBrowserAsync, WebBrowserPresentationStyle } from "expo-web-browser"

/**
 * url をアプリの中のブラウザ（iOS は SFSafariViewController、Android は Custom Tabs）で開く。web 表示では別の窓で開く。
 * 開けなかったときは警告のログだけ出す
 */
export const openInAppBrowser = (url: string): void => {
  openBrowserAsync(url, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC }).catch((error: unknown) => console.warn("Failed to open url:", error))
}
