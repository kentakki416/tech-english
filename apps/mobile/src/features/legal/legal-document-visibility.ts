import type { PlatformOSType } from "react-native"

import { canShowProPurchaseGuidance } from "@/features/plan/pro-purchase-guidance"

import type { LegalDocumentSlug } from "./legal-documents"

/**
 * slug の法務の文書を、文書の一覧に出すかを返す。特定商取引法に基づく表記は、Pro の申し込みへの導線を出す platform でだけ true
 */
export const shouldListLegalDocument = (slug: LegalDocumentSlug, platformOs: PlatformOSType): boolean => {
  /**
   * 特定商取引法に基づく表記は web での販売の表示で、申し込みへの導線を出さない iOS・Android のアプリの中では何も売らないので出さない
   */
  return slug !== "commerce-disclosure" || canShowProPurchaseGuidance(platformOs)
}
