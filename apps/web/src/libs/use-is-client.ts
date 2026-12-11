"use client"

import { useSyncExternalStore } from "react"

/**
 * 外の値の変化を何も購読せず、何もしない解除の関数を返す
 */
const subscribeNothing = () => () => undefined

/**
 * 端末にしか無いもの（localStorage など）を読んでよいかを返す。サーバーの描画と hydration の間は false、その後は true を返し、
 * クライアントの遷移で初めて描画されるときは最初から true
 */
export const useIsClient = (): boolean => useSyncExternalStore(subscribeNothing, () => true, () => false)
