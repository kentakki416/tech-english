import { MEMBERSHIP_TIERS } from "../const/membership-tier"
import type { MembershipTier } from "../types/membership-tier"

/**
 * 文字列が会員種別（MEMBERSHIP_TIERS）のどれかかを判定し、MembershipTier に絞り込む
 */
export const isMembershipTier = (value: string): value is MembershipTier =>
  (MEMBERSHIP_TIERS as readonly string[]).includes(value)
