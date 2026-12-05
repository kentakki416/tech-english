"use client"

import { createContext, useContext } from "react"

/**
 * 完了の区画の中の動き（札の数え上げ）を出すか。区画の外で札だけを使うときは出す
 */
export const CompletionMotionContext = createContext(true)

export const useIsCompletionAnimated = (): boolean => useContext(CompletionMotionContext)
