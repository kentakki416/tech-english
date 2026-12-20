"use client"

import { useEffect } from "react"

import { rememberPassageListCondition } from "@/features/passage/passage-list-memory"
import type { PassageListCondition } from "@/features/passage/passage-query"

/**
 * 何も表示せず、描画したときと条件が変わったときに、読解の一覧の条件を覚える
 */
export function RememberPassageListCondition({ condition }: { condition: PassageListCondition }) {
  useEffect(() => {
    rememberPassageListCondition(condition)
  }, [condition])
  return null
}
