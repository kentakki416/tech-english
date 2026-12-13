import { CharacterMotionCookieProvider } from "@/components/features/character-motion/CharacterMotionCookieProvider"

/**
 * ナビの無い文法の章末テストの頁の共通の枠。設定の「キャラクターの動きを止める」を読み、中の頁のルミに渡す
 */
export default function GrammarTestLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <CharacterMotionCookieProvider>{children}</CharacterMotionCookieProvider>
}
