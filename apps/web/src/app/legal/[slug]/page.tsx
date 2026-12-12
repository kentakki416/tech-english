import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { LegalMarkdown } from "@/components/features/legal/LegalMarkdown"
import { UnresolvedMarkedText } from "@/components/features/legal/UnresolvedMark"
import { env } from "@/env"
import { readLegalMarkdown } from "@/features/legal/legal-document-source"
import { findLegalDocument, LEGAL_DOCUMENTS } from "@/features/legal/legal-documents"
import { assertLegalTextReleasable } from "@/features/legal/unresolved-marks"

type Props = {
  params: Promise<{ slug: string }>
}

/**
 * 文面はリポジトリの Markdown だけから作るので、ビルドのときに HTML にする。【】の印の確かめもビルドのときに効かせる
 */
export const dynamic = "force-static"
export const dynamicParams = false

/**
 * ビルドのときに作る頁の slug を、法務の文書の一覧から返す
 */
export function generateStaticParams(): Array<{ slug: string }> {
  return LEGAL_DOCUMENTS.map(({ slug }) => ({ slug }))
}

/**
 * 頁の題名を文書の名前にする。無い slug なら「ページが見つかりません」にする
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return { title: findLegalDocument(slug)?.title ?? "ページが見つかりません" }
}

/**
 * 法務の文書の頁。文面の Markdown と、制定日・改定日を表示する。本番のデプロイのビルドで【】の印が残っていたら、ビルドを落とす
 */
export default async function LegalDocumentPage({ params }: Props) {
  const { slug } = await params
  const document = findLegalDocument(slug)
  if (!document) notFound()

  const markdown = await readLegalMarkdown(document.slug)
  assertLegalTextReleasable({
    text: [markdown, document.enactedOn, document.revisedOn ?? ""].join("\n"),
    title: document.title,
    vercelEnv: env.VERCEL_ENV,
  })

  return (
    <main className="mx-auto max-w-2xl px-4 pt-4 pb-16 sm:px-6 sm:pt-8">
      <article>
        <LegalMarkdown markdown={markdown} />
        <dl className="mt-12 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-line pt-6 text-sm text-fg-muted">
          <dt>制定日</dt>
          <dd><UnresolvedMarkedText text={document.enactedOn} /></dd>
          <dt>改定日</dt>
          <dd><UnresolvedMarkedText text={document.revisedOn ?? "なし"} /></dd>
        </dl>
      </article>
    </main>
  )
}
