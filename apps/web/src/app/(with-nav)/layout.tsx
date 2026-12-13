import { CharacterMotionCookieProvider } from "@/components/features/character-motion/CharacterMotionCookieProvider"
import { AppShell } from "@/components/features/navigation/AppShell"

/**
 * ナビのある画面の共通の枠。ナビ（AppShell）の中に頁を表示し、設定の「キャラクターの動きを止める」を読んで頁のルミに渡す
 */
export default function WithNavLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  /**
   * ナビはページごとに描かず、ここで描く。レイアウトはページを移っても描き直されないので、移る間にナビが消えたりずれたりしない
   */
  return (
    <CharacterMotionCookieProvider>
      <AppShell>{children}</AppShell>
    </CharacterMotionCookieProvider>
  )
}
