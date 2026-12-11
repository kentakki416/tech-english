"use client"

import { useEffect } from "react"

import { setupEventFlushOnHide } from "@/libs/event-tracker"

/**
 * 何も描かない。置いている間、タブが隠れたとき・閉じるときに、送らずにためている分析のイベントを送るよう購読し、外れると購読をやめる
 */
export function EventFlushOnHide() {
  useEffect(() => setupEventFlushOnHide(), [])
  return null
}
