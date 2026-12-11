import { useEffect, useState } from "react"
import { useColorScheme as useRNColorScheme } from "react-native"

/**
 * web 表示で、端末のライト / ダークの設定を返す。hydration が終わるまでは light を返す
 */
export function useColorScheme() {
  const [hasHydrated, setHasHydrated] = useState(false)

  useEffect(() => {
    setHasHydrated(true)
  }, [])

  const colorScheme = useRNColorScheme()

  /**
   * 静的レンダリングの HTML と合わせるため、端末の設定はクライアントで hydration が終わってから使う
   */
  if (hasHydrated) {
    return colorScheme
  }

  return "light"
}
