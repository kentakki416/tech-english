import type { PlatformOSType } from "react-native"

/**
 * Pro の申し込みへの導線（Pro を勧める文と、web のプランの画面へのリンク）を出してよいかを返す。web 表示だけ true
 */
export const canShowProPurchaseGuidance = (platformOs: PlatformOSType): boolean => {
  /**
   * App Store と Google Play の決まりでは、アプリの外の申し込みへ誘う文とリンクに、許可（entitlement）と手数料が要るので、iOS・Android では出さない
   */
  return platformOs === "web"
}
