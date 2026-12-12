export type LegalDocumentSlug = "commerce-disclosure" | "external-transmission" | "privacy" | "terms"

export type LegalDocument = {
  /**
   * 文書を定めた日。オーナーが公開の日を決めるまでは【】の印のまま
   */
  enactedOn: string
  href: string
  /**
   * 最後に改定した日。改定していなければ null
   */
  revisedOn: string | null
  slug: LegalDocumentSlug
  title: string
}

const PUBLIC_RELEASE_DATE_MARK = "【オーナーが記入：公開の日】"

export const LEGAL_DOCUMENT_BY_SLUG: Record<LegalDocumentSlug, LegalDocument> = {
  "commerce-disclosure": { enactedOn: PUBLIC_RELEASE_DATE_MARK, href: "/legal/commerce-disclosure", revisedOn: null, slug: "commerce-disclosure", title: "特定商取引法に基づく表記" },
  "external-transmission": { enactedOn: PUBLIC_RELEASE_DATE_MARK, href: "/legal/external-transmission", revisedOn: null, slug: "external-transmission", title: "外部送信について" },
  privacy: { enactedOn: PUBLIC_RELEASE_DATE_MARK, href: "/legal/privacy", revisedOn: null, slug: "privacy", title: "プライバシーポリシー" },
  terms: { enactedOn: PUBLIC_RELEASE_DATE_MARK, href: "/legal/terms", revisedOn: null, slug: "terms", title: "利用規約" },
}

/**
 * 文書を画面に並べるときの順の一覧
 */
export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
  LEGAL_DOCUMENT_BY_SLUG.terms,
  LEGAL_DOCUMENT_BY_SLUG.privacy,
  LEGAL_DOCUMENT_BY_SLUG["commerce-disclosure"],
  LEGAL_DOCUMENT_BY_SLUG["external-transmission"],
]

/**
 * slug の文書を返す。無い slug なら null を返す
 */
export const findLegalDocument = (slug: string): LegalDocument | null =>
  LEGAL_DOCUMENTS.find(document => document.slug === slug) ?? null
