import { HudXpChip } from "@/components/features/xp/HudXpChip"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"
import { defineClassNames } from "@/libs/class-names"
import { ignoreUnlessNavigation } from "@/libs/session"

import { AvatarMenu } from "./AvatarMenu"
import { hasStudiedToday } from "./streak-status"
import { StreakIndicatorButton } from "./StreakIndicatorButton"

/**
 * side はサイドバーの下（サイドバーを広げたときはアバターだけ）、side-header はサイドバーのロゴの下（サイドバーを広げたときだけ）、top は 640px 未満の上のバー
 */
type NavStatusLayout = "side" | "side-header" | "top"

/**
 * 取得の間の空の場所を、取得後の NavStatus と同じ大きさにしてナビの中の物を動かさない。NavStatus の中身を変えたら合わせて直す。
 * HUD の札は厚みの分（4px）を含めて 40px。side は、アイコンだけのサイドバーでは連続学習日数の札（40px）・XP の札（輪・数・単位を縦に積んで 80px）・
 * アバター（44px）を間 12px で縦に並べた高さ、サイドバーを広げたときはアバターの高さ。top の幅は、2 つの札が 1 桁の日数と 3 桁の XP のときの幅
 */
const PLACEHOLDER_SIZE_CLASS: Record<NavStatusLayout, string> = defineClassNames({
  "side": "h-47 nav-wide:h-11",
  "side-header": "h-10",
  "top": "h-11 w-54",
})

/**
 * NavStatus を取得する間、layout ごとに取得後と同じ大きさの空の場所を出す（読み上げない）
 */
export function NavStatusPlaceholder({ layout }: { layout: NavStatusLayout }) {
  return <div aria-hidden className={PLACEHOLDER_SIZE_CLASS[layout]} />
}

/**
 * ナビに、HUD の札（連続学習日数と救済の残り〈押すと救済の説明〉・XP の累計とレベル）とアカウントのメニューを layout に合わせて並べる。
 * side はサイドバーの下に縦に並べ（サイドバーを広げたときはアバターだけ）、side-header は 2 つの札、top は 3 つを横に並べる。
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
          <div className="flex flex-col items-stretch gap-3 nav-wide:hidden">
            {streakProps && <StreakIndicatorButton {...streakProps} layout="side" />}
            {/**
              * 幅 72px のアイコンだけのサイドバーで、5 桁（「10,808 XP」）を横に並べるとはみ出すので、XP の札の中を縦に積む
              */}
            <HudXpChip isStacked level={stats.xp.level} total={stats.xp.total} />
          </div>
        )}
        <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement="top" />
      </div>
    )
  case "side-header":
    /**
     * 3 桁の日数と 5 桁の XP のように 1 行に収まらないときは、XP の札を次の行に回す
     */
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {streakProps && <StreakIndicatorButton {...streakProps} layout="side-header" />}
        {stats && <HudXpChip level={stats.xp.level} total={stats.xp.total} />}
      </div>
    )
  case "top":
    /**
     * 320px でもロゴの押せる範囲に掛からず 2 つの札とアバターが 1 行に並ぶよう、XP の札は幅 360px 未満で「Lv」を外して詰まる
     */
    return (
      <div className="flex items-center gap-1.5">
        {streakProps && <StreakIndicatorButton {...streakProps} layout="top" />}
        {stats && <HudXpChip level={stats.xp.level} total={stats.xp.total} />}
        <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement="bottom" />
      </div>
    )
  }
}
