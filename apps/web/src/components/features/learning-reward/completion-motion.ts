"use client"

import { createContext, useContext } from "react"

/**
 * 完了の区画の外で札だけを使うときは数える（既定の true）
 */
export const CompletionMotionContext = createContext(true)

/**
 * 札を出る順の動きで出すか（完了の区画が動きの途中か）を返す。完了の区画の外では true
 */
export const useIsCompletionAnimated = (): boolean => useContext(CompletionMotionContext)
