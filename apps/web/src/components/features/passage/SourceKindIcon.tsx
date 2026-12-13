import type { PassageListItemResponse } from "@repo/api-schema"

type SourceKind = PassageListItemResponse["source"]["kind"]

/**
 * 英文の取得元の種類を、GitHub はコードの括弧、公式ドキュメントは紙の形の印で描く。読み上げには出さない
 */
export function SourceKindIcon({ kind }: { kind: SourceKind }) {
  /**
   * 他社のロゴ（GitHub のマーク・各ドキュメントのロゴ）は商標なので使わない
   */
  return (
    <svg aria-hidden className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      {kind === "github"
        ? <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" />
        : <path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M9 13h6M9 17h6" />}
    </svg>
  )
}
