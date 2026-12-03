import { unstable_rethrow } from "next/navigation"

import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"

import { AvatarMenu } from "./AvatarMenu"
import { StreakIndicator } from "./StreakIndicator"

/**
 * ナビの取得の失敗でページ全体を落とさない。ただし Next.js の redirect（getUser がセッション切れのときに投げる）などは投げ直し、ログイン画面へ移す
 */
const ignoreUnlessNavigation = (error: unknown): null => {
  unstable_rethrow(error)
  return null
}

export async function NavStatus({ layout }: { layout: "side" | "top" }) {
  const [user, stats] = await Promise.all([getUser().catch(ignoreUnlessNavigation), getUserStats().catch(ignoreUnlessNavigation)])
  const hasStudiedToday = stats?.streak.recent_days.at(-1)?.has_studied ?? false

  return (
    <div className={layout === "side" ? "flex flex-col items-center gap-3 lg:flex-row lg:justify-between lg:px-2" : "flex items-center gap-3"}>
      {stats && <StreakIndicator current={stats.streak.current} hasStudiedToday={hasStudiedToday} />}
      <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement={layout === "side" ? "top" : "bottom"} />
    </div>
  )
}
