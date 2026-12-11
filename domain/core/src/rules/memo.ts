import type { MembershipTier } from "../types/membership-tier"

/**
 * 会員種別でメモを共有できるかを判定する。silver と gold なら true
 */
export const canShareMemo = (tier: MembershipTier): boolean => tier === "silver" || tier === "gold"
