"use client"

import { createContext, useContext } from "react"

/**
 * 完了の区画の外で札だけを使うときは数える（既定の true）
 */
export const CompletionMotionContext = createContext(true)

export const useIsCompletionAnimated = (): boolean => useContext(CompletionMotionContext)
