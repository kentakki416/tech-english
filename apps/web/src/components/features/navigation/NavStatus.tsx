import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"
import { defineClassNames } from "@/libs/class-names"
import { ignoreUnlessNavigation } from "@/libs/session"

import { AvatarMenu } from "./AvatarMenu"
import { hasStudiedToday } from "./streak-status"
import { StreakIndicatorButton } from "./StreakIndicatorButton"
import { XpIndicator } from "./XpIndicator"

/**
 * side はサイドバーの下（サイドバーを広げたときはアバターだけ）、side-header はサイドバーのロゴの下（サイドバーを広げたときだけ）、top は 640px 未満の上のバー
 */
type NavStatusLayout = "side" | "side-header" | "top"

/**
 * 取得の間の空の場所を、取得後の NavStatus と同じ大きさにしてナビの中の物を動かさない。NavStatus の中身を変えたら合わせて直す。
 * side は、アイコンだけのサイドバーでは連続学習日数（24px と救済の印の 6px を間 6px で縦に並べた 36px）・XP（数字 24px と単位 16px）・アバター（44px）を間 12px で縦に並べた高さ、サイドバーを広げたときはアバターの高さ。
 * top の幅は 3 桁の XP のときの幅
 */
const PLACEHOLDER_SIZE_CLASS: Record<NavStatusLayout, string> = defineClassNames({
  "side": "h-36 nav-wide:h-11",
  "side-header": "h-6",
  "top": "h-11 w-46",
})

/**
 * NavStatus を取得する間、layout ごとに取得後と同じ大きさの空の場所を出す（読み上げない）
 */
export function NavStatusPlaceholder({ layout }: { layout: NavStatusLayout }) {
  return <div aria-hidden className={PLACEHOLDER_SIZE_CLASS[layout]} />
}

/**
 * ナビに、連続学習日数と救済の残り（押すと救済の説明）・XP の累計・アカウントのメニューを layout に合わせて並べる。
 * side はサイドバーの下に縦に並べ（サイドバーを広げたときはアバターだけ）、side-header は連続学習日数と XP、top は 3 つを横に並べる。
 * 学習の記録を取れなかったときは連続学習日数と XP を出さず、ユーザーを取れなかったときはアバターを名前と画像なしで出す
 */
export async function NavStatus({ layout }: { layout: NavStatusLayout }) {
  const [user, stats] = await Promise.all([getUser().catch(ignoreUnlessNavigation), getUserStats().catch(ignoreUnlessNavigation)])
  const streakProps = stats && {
    current: stats.streak.current,
    hasStudiedToday: hasStudiedToday(stats.streak),
    rescues: {
      available: stats.streak.rescues_available,
      earnIntervalDays: stats.streak.rescue_earn_interval_days,
      max: stats.streak.rescues_max,
    },
  }

  switch (layout) {
  case "side":
    return (
      <div className="flex flex-col items-center gap-3 nav-wide:items-end nav-wide:px-2">
        {stats && (
          <div className="flex flex-col items-center gap-3 nav-wide:hidden">
            {streakProps && <StreakIndicatorButton {...streakProps} layout="side" />}
            <XpIndicator isUnitBelow total={stats.xp.total} />
          </div>
        )}
        <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement="top" />
      </div>
    )
  case "side-header":
    return (
      <div className="flex h-6 items-center gap-4">
        {streakProps && <StreakIndicatorButton {...streakProps} layout="side-header" />}
        {stats && <XpIndicator total={stats.xp.total} />}
      </div>
    )
  case "top":
    return (
      <div className="flex items-center gap-3">
        {streakProps && <StreakIndicatorButton {...streakProps} layout="top" />}
        {stats && <XpIndicator total={stats.xp.total} />}
        <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement="bottom" />
      </div>
    )
  }
}
