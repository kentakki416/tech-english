import Link from "next/link"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { LEGAL_DOCUMENTS } from "@/features/legal/legal-documents"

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
              <Link className={`inline-flex min-h-11 items-center rounded-sm text-xs text-fg-muted hover:text-fg ${FOCUS_RING_CLASS}`} href={document.href}>
                {document.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  )
}
