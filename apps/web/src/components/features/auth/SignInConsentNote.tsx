import Link from "next/link"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { LEGAL_DOCUMENT_BY_SLUG } from "@/features/legal/legal-documents"
import { defineClassNames } from "@/libs/class-names"

const CONSENT_LINK_CLASS = `${TAP_TARGET_CLASS} ${defineClassNames("rounded-sm text-fg underline underline-offset-2 hover:text-primary-bright")} ${FOCUS_RING_CLASS}`

/**
 * ログインのボタンの下に置く注記。ログインすると利用規約とプライバシーポリシー（リンク）に同意したとみなす文と、初回はアカウントが自動で作られ GitHub のリポジトリにはアクセスしないことを表示する
 */
export function SignInConsentNote() {
  return (
    <>
      {/**
        * 規約を定型約款として扱うため、ログインの前に規約を示す。チェックボックスにはせず、ログインの手間を増やさない
        */}
      <p className="mt-3 text-xs leading-[1.8] text-fg-muted [word-break:auto-phrase]">
        ログインすると
        <Link className={CONSENT_LINK_CLASS} href={LEGAL_DOCUMENT_BY_SLUG.terms.href}>{LEGAL_DOCUMENT_BY_SLUG.terms.title}</Link>
        と
        <Link className={CONSENT_LINK_CLASS} href={LEGAL_DOCUMENT_BY_SLUG.privacy.href}>{LEGAL_DOCUMENT_BY_SLUG.privacy.title}</Link>
        に同意したものとみなします。
      </p>
      <p className="mt-2 text-xs text-fg-faint [word-break:auto-phrase]">初回はアカウントが自動で作られます。GitHub のリポジトリにはアクセスしません。</p>
    </>
  )
}
