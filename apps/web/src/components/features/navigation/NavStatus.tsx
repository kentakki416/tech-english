import { unstable_rethrow } from "next/navigation"

import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"
import { defineClassNames } from "@/libs/class-names"

import { AvatarMenu } from "./AvatarMenu"
import { StreakIndicator } from "./StreakIndicator"

type NavStatusLayout = "side" | "top"

/**
 * 取得の間の空の場所を、取得後の NavStatus と同じ大きさにしてナビの中の物を動かさない。NavStatus の中身を変えたら合わせて直す。
 * サイドバーは、1024px 未満は連続学習日数（24px）・間（12px）・アバター（44px）を縦に、1024px 以上は横に並べた高さ
 */
const PLACEHOLDER_SIZE_CLASS: Record<NavStatusLayout, string> = defineClassNames({
  side: "h-20 lg:h-11",
  top: "h-11 w-28",
})

/**
 * ナビの取得の失敗でページ全体を落とさない。ただし Next.js の redirect（getUser がセッション切れのときに投げる）などは投げ直し、ログイン画面へ移す
 */
const ignoreUnlessNavigation = (error: unknown): null => {
  unstable_rethrow(error)
  return null
}

export function NavStatusPlaceholder({ layout }: { layout: NavStatusLayout }) {
  return <div aria-hidden className={PLACEHOLDER_SIZE_CLASS[layout]} />
}

export async function NavStatus({ layout }: { layout: NavStatusLayout }) {
  const [user, stats] = await Promise.all([getUser().catch(ignoreUnlessNavigation), getUserStats().catch(ignoreUnlessNavigation)])
  const hasStudiedToday = stats?.streak.recent_days.at(-1)?.has_studied ?? false

  return (
    <div className={layout === "side" ? "flex flex-col items-center gap-3 lg:flex-row lg:justify-between lg:px-2" : "flex items-center gap-3"}>
      {stats && <StreakIndicator current={stats.streak.current} hasStudiedToday={hasStudiedToday} />}
      <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement={layout === "side" ? "top" : "bottom"} />
    </div>
  )
}
