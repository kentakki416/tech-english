import Link from "next/link"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { LEGAL_DOCUMENTS } from "@/features/legal/legal-documents"

/**
 * 法務のフッターの高さを CSS 変数 `--legal-footer-h` に入れるクラス。フッターを置く枠に付ける。
 * 高さは上の線 1px・上下の余白・高さ 44px のリンクの行。リンクは 500px くらいより狭いと 2 行に折り返すので、640px 未満は 2 行で数える
 */
export const LEGAL_FOOTER_HEIGHT_CLASS = "[--legal-footer-h:calc(1px+7rem)] sm:[--legal-footer-h:calc(1px+4.25rem)]"

/**
 * 頁の下に、法務の 4 つの文書へのリンクを出す
 */
export function LegalFooter() {
  return (
    <footer className="border-t border-line px-4 py-3 sm:px-6">
      <nav aria-label="規約とポリシー">
        <ul className="flex flex-wrap justify-center gap-x-5">
          {LEGAL_DOCUMENTS.map(document => (
            <li key={document.slug}>
              {/**
                * 先読みしない。フッターは本文の読み込み中から画面に入るので、先読みが 4 ページ分の取得をホームの本文の取得と取り合わせ、
                * 本文より骨組みが先に出る回が増える（Lighthouse で確かめた）。法務のページは開く人が少なく、先読みの得が小さい
                */}
              <Link className={`inline-flex min-h-11 items-center rounded-sm text-xs text-fg-muted hover:text-fg ${FOCUS_RING_CLASS}`} href={document.href} prefetch={false}>
                {document.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  )
}
