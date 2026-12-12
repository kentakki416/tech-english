import type { ReactNode } from "react"

import { CharacterMotionProvider } from "@/components/ui/character-motion"
import { readIsCharacterMotionStopped } from "@/features/character-motion/character-motion-cookie"

/**
 * この端末の cookie から設定の「キャラクターの動きを止める」を読み、中の画面のルミに渡す
 */
export async function CharacterMotionCookieProvider({ children }: { children: ReactNode }) {
  const isCharacterMotionStopped = await readIsCharacterMotionStopped()
  return <CharacterMotionProvider isStopped={isCharacterMotionStopped}>{children}</CharacterMotionProvider>
}
