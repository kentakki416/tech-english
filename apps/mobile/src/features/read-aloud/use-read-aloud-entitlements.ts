import { useEffect, useState } from "react"

import type { GetUserPlanResponse } from "@repo/api-schema"

import { planApi } from "@/features/plan/plan.api"

/**
 * 読み上げの Pro だけの使い方を、今のプランで使えるか（api のできることの項目）
 */
export type ReadAloudEntitlements = Pick<GetUserPlanResponse["entitlements"], "can_change_playback_rate" | "can_follow_highlight" | "can_play_by_paragraph">

const NO_READ_ALOUD_ENTITLEMENTS: ReadAloudEntitlements = {
  can_change_playback_rate: false,
  can_follow_highlight: false,
  can_play_by_paragraph: false,
}

/**
 * 開いたときに今のプランを api から取得し、読み上げの Pro だけの使い方（速度の変更・単語の追従・段落ごとの再生）を使えるかを返す。
 * 取得するまでと取得に失敗したときは、どれも使えないことにする（全文の等速の再生だけ）
 */
export function useReadAloudEntitlements(): ReadAloudEntitlements {
  const [entitlements, setEntitlements] = useState<ReadAloudEntitlements>(NO_READ_ALOUD_ENTITLEMENTS)

  useEffect(() => {
    let isActive = true
    /**
     * プランを取得して、読み上げの項目だけを state に入れる。画面を離れた後に届いた結果は捨てる
     */
    const loadReadAloudEntitlements = async () => {
      try {
        const userPlan = await planApi.get()
        if (!isActive) return
        setEntitlements({
          can_change_playback_rate: userPlan.entitlements.can_change_playback_rate,
          can_follow_highlight: userPlan.entitlements.can_follow_highlight,
          can_play_by_paragraph: userPlan.entitlements.can_play_by_paragraph,
        })
      } catch (error) {
        console.warn("Failed to fetch user plan:", error)
      }
    }
    void loadReadAloudEntitlements()
    return () => {
      isActive = false
    }
  }, [])

  return entitlements
}
