export const BOTTOM_NAV_ID = "bottom-nav"

/**
 * 下のタブが画面の下を覆っている高さ（px。上の線と端末の下の余白〈safe-area〉を含む）を返す。下のタブが無い・出ていない（640px 以上）ときは 0
 */
export const measureBottomNavHeight = (): number => document.getElementById(BOTTOM_NAV_ID)?.getBoundingClientRect().height ?? 0
