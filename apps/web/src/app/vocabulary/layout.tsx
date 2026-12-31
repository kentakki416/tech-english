import { CharacterMotionCookieProvider } from "@/components/features/character-motion/CharacterMotionCookieProvider"

/**
 * ナビの無い単語帳の 1 回分の画面の共通の枠。設定の「キャラクターの動きを止める」を読み、中の画面のルミに渡す
 */
export default function VocabularySessionLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <CharacterMotionCookieProvider>{children}</CharacterMotionCookieProvider>
}
