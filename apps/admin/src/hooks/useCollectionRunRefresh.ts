import { useRouter } from "next/navigation"
import { useEffect } from "react"

/**
 * 収集は数秒〜数分なので、押した後に結果へ切り替わるのを待てる長さにする
 */
const COLLECTION_RUN_REFRESH_INTERVAL_MS = 3_000

/**
 * 収集中（isCollecting が true）の間、COLLECTION_RUN_REFRESH_INTERVAL_MS ごとに router.refresh() で画面のデータ（収集の状態）を取り直す。収集中でなくなれば止める
 */
export function useCollectionRunRefresh(isCollecting: boolean) {
  const router = useRouter()

  useEffect(() => {
    if (!isCollecting) return
    const timer = setInterval(() => router.refresh(), COLLECTION_RUN_REFRESH_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [isCollecting, router])
}
