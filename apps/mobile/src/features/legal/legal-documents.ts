import { env } from "@/env"

export type LegalDocumentSlug = "commerce-disclosure" | "external-transmission" | "privacy" | "terms"

export type LegalDocument = {
  slug: LegalDocumentSlug
  title: string
  /**
   * 文面は web の画面にだけ置き、mobile はその画面を開く（mobile に写すと web の改定から取り残されるため）
   */
  url: string
}

/**
 * slug の文書の、web のアプリから開く版の画面（`/legal/app/{slug}`）の URL を作る
 */
const buildLegalDocumentUrl = (slug: LegalDocumentSlug): string => `${env.EXPO_PUBLIC_WEB_URL}/legal/app/${slug}`

/**
 * slug は web の `/legal/app/{slug}` の画面を指すので、slug と名前は web の `legal-documents.ts` と同じにする
 */
export const LEGAL_DOCUMENT_BY_SLUG: Record<LegalDocumentSlug, LegalDocument> = {
  "commerce-disclosure": { slug: "commerce-disclosure", title: "特定商取引法に基づく表記", url: buildLegalDocumentUrl("commerce-disclosure") },
  "external-transmission": { slug: "external-transmission", title: "外部送信について", url: buildLegalDocumentUrl("external-transmission") },
  privacy: { slug: "privacy", title: "プライバシーポリシー", url: buildLegalDocumentUrl("privacy") },
  terms: { slug: "terms", title: "利用規約", url: buildLegalDocumentUrl("terms") },
}

/**
 * 文書を画面に並べるときの順の一覧。web の `legal-documents.ts` と同じ順にする
 */
export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
  LEGAL_DOCUMENT_BY_SLUG.terms,
  LEGAL_DOCUMENT_BY_SLUG.privacy,
  LEGAL_DOCUMENT_BY_SLUG["commerce-disclosure"],
  LEGAL_DOCUMENT_BY_SLUG["external-transmission"],
]
