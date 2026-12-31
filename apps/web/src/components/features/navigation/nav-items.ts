export type NavItemKey = "design" | "grammar" | "home" | "passages" | "progress" | "vocabulary"

export type NavItem = {
  href: string
  key: NavItemKey
  label: string
  /**
   * exact は href と同じ URL だけ、prefix は href の下の URL（`/passages/42` など）でも今いる項目にする
   */
  match: "exact" | "prefix"
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", key: "home", label: "ホーム", match: "exact" },
  { href: "/passages", key: "passages", label: "読解", match: "prefix" },
  { href: "/vocabulary", key: "vocabulary", label: "単語", match: "prefix" },
  { href: "/grammar", key: "grammar", label: "文法", match: "prefix" },
  { href: "/progress", key: "progress", label: "進捗", match: "prefix" },
]

/**
 * 学習の入口ではないので NAV_ITEMS に入れない
 */
export const DESIGN_GALLERY_NAV_ITEM: NavItem = { href: "/design", key: "design", label: "デザイン", match: "prefix" }

/**
 * 今のパスが item の項目のページなら true を返す。exact は href と同じパスだけ、prefix は href とその下のパス（`/passages/42`）を当てる。
 * 前方一致は `/` の区切りで見る（`/passages-archive` は読解にしない）
 */
export const isNavItemActive = (pathname: string, item: NavItem): boolean =>
  item.match === "exact" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)

/**
 * 1024px 以上でもナビをアイコンだけにするページなら true を返す。文法の節のページ（`/grammar/{章}/{節}`）が当たり、目次と本文を横に並べるためにナビを狭くする
 */
export const isCompactNavPath = (pathname: string): boolean => /^\/grammar\/[^/]+\/[^/]+$/.test(pathname)
