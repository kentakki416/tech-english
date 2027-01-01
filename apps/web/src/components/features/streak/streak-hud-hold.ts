import { createHudHold } from "@/components/features/navigation/hud-hold"

/**
 * ナビの HUD の連続学習日数の札（日数・今日学習したか・救済の残り）を止めておく入れ物
 */
export const streakHudHold = createHudHold()

/**
 * ナビの HUD の連続学習日数の札の、明かりの点に付ける印
 */
export const STREAK_HUD_LAMP_ATTRIBUTE = "data-streak-hud-lamp"
