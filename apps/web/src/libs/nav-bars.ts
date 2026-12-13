export const TOP_NAV_BAR_ID = "top-nav-bar"

export const BOTTOM_NAV_BAR_ID = "bottom-nav-bar"

/**
 * id の要素の高さ（px）を返す。要素が無い・出ていない（display: none）ときは 0
 */
const measureElementHeight = (id: string): number => document.getElementById(id)?.getBoundingClientRect().height ?? 0

/**
 * 640px 未満で画面の上下に重なるナビのバー（上のバーと下のタブ）が、画面を覆っている高さ（px。線と端末の下の余白〈safe-area〉を含む）を返す。
 * バーが無い・出ていない（640px 以上）ときは 0
 */
export const measureNavBarHeights = (): { bottom: number, top: number } => ({
  bottom: measureElementHeight(BOTTOM_NAV_BAR_ID),
  top: measureElementHeight(TOP_NAV_BAR_ID),
})
