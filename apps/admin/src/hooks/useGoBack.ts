import { useRouter } from "next/navigation"

/**
 * 前の画面に戻る関数を返す
 */
const useGoBack = () => {
  const router = useRouter()

  /**
   * ブラウザの履歴があれば 1 つ前の画面に戻り、無ければ（URL を直接開いたとき）ダッシュボード（/）に移る
   */
  const goBack = () => {
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push("/")
    }
  }

  return goBack
}

export default useGoBack
