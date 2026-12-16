import { useEffect } from "react"

import { reloadLocation } from "./browser-location"

/**
 * ブラウザの戻る・進むで、頁が bfcache（前に開いた頁を状態ごと残したもの）から戻されたら、頁を読み込み直す
 */
export const useReloadOnBackForwardRestore = () => {
  useEffect(() => {
    /**
     * Stripe へ外部の redirect で移る途中の状態（押せないボタン）のまま戻されるので、読み込み直して今の内容で出し直す
     */
    const reloadIfRestored = (event: PageTransitionEvent) => {
      if (event.persisted) reloadLocation()
    }
    window.addEventListener("pageshow", reloadIfRestored)
    return () => window.removeEventListener("pageshow", reloadIfRestored)
  }, [])
}
