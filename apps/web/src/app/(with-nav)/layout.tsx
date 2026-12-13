import { CharacterMotionCookieProvider } from "@/components/features/character-motion/CharacterMotionCookieProvider"
import { AppShell } from "@/components/features/navigation/AppShell"
import { GuestShell } from "@/components/features/navigation/GuestShell"
import { getAccessToken } from "@/libs/auth"

/**
 * ナビのある画面の共通の枠。ナビ（AppShell）の中に頁を表示し、設定の「キャラクターの動きを止める」を読んで頁のルミに渡す。
 * ログインしていないときは、ナビの代わりにロゴとログインのボタンだけの枠（GuestShell）に出す
 */
export default async function WithNavLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const isSignedIn = (await getAccessToken()) !== null
  /**
   * ナビはページごとに描かず、ここで描く。レイアウトはページを移っても描き直されないので、移る間にナビが消えたりずれたりしない
   */
  return (
    <CharacterMotionCookieProvider>
      {isSignedIn ? <AppShell>{children}</AppShell> : <GuestShell>{children}</GuestShell>}
    </CharacterMotionCookieProvider>
  )
}
