import { CharacterMotionCookieProvider } from "@/components/features/character-motion/CharacterMotionCookieProvider"

/**
 * ナビの無い読解の問題と結果の画面の共通の枠。設定の「キャラクターの動きを止める」を読み、中の画面のルミに渡す
 */
export default function AttemptsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <CharacterMotionCookieProvider>{children}</CharacterMotionCookieProvider>
}
