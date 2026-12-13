"use client"

import { createContext, type ReactNode, useContext } from "react"

/**
 * 設定の「キャラクターの動きを止める」がオンか。provider の外では動かす（既定の false）
 */
const CharacterMotionStoppedContext = createContext(false)

/**
 * 設定の「キャラクターの動きを止める」のオン・オフ（isStopped）を、中の部品に渡す
 */
export function CharacterMotionProvider({ children, isStopped }: { children: ReactNode, isStopped: boolean }) {
  return <CharacterMotionStoppedContext value={isStopped}>{children}</CharacterMotionStoppedContext>
}

/**
 * 設定の「キャラクターの動きを止める」がオンかを返す
 */
export const useIsCharacterMotionStopped = (): boolean => useContext(CharacterMotionStoppedContext)
